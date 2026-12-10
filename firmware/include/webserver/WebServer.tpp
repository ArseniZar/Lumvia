#pragma once
#include "WebServer.h"

template <typename ModelRequest, typename ModelResponse>
void WebServer::registerEndpoint(const char *uri, HTTPMethod httpMethod, EndpointType type, std::function<ModelResponse(ModelRequest &)> handler)
{
    static_assert(std::is_base_of<api::webserver::ModelBaseRequest, ModelRequest>::value, "Request must be void or inherit from api::webserver::ModelBaseRequest");

    Endpoint endpoint(uri, httpMethod);
    endpoint.setType(type);

    handlers[endpoint] = [handler, this](ghttp::ServerBase::Request &request)
    {
        logger.log(LOG_DEBUG, F("(WebServer::registerEndpoint) Received request with body"));

        StreamReader &reader = request.body();
        if (reader.isChunked())
        {
            logger.log(LOG_WARN, F("(WebServer::registerEndpoint) Chunked request body"));
            const auto response = api::ErrorResponse(411, F("Request body must have Content-Length"));
            gson::Str payload = api::webserver::serializeResponse(response);
            logger.log(LOG_DEBUG, [&]() -> String256
                       { String256 buf; buf.add(F("(WebServer::registerEndpoint) Response sent (error chunked body), payload: '")); buf.add(Text(payload).c_str()); buf.add('\''); return buf; });

            server.sendSingle(payload, response.getCode(), F("application/json"));
            return;
        }

        const size_t length = reader.length();
        if (length == 0)
        {
            logger.log(LOG_WARN, F("(WebServer::registerEndpoint) Empty request body"));
            const auto response = api::ErrorResponse(400, F("Request body is empty"));
            gson::Str payload = api::webserver::serializeResponse(response);
            logger.log(LOG_DEBUG, [&]() -> String256
                       { String256 buf; buf.add(F("(WebServer::registerEndpoint) Response sent (error empty body), payload: '")); buf.add(Text(payload).c_str()); buf.add('\''); return buf; });

            server.sendSingle(payload, response.getCode(), F("application/json"));
            return;
        }

        if (length > WEBSERVER_MAX_BODY_SIZE)
        {
            logger.log(LOG_WARN, [&]() -> String128
                       { String128 buf; buf.add(F("(WebServer::registerEndpoint) Request body too large, length: ")); buf.add(length); return buf; });
            const auto response = api::ErrorResponse(413, F("Request body is too large"));
            gson::Str payload = api::webserver::serializeResponse(response);
            logger.log(LOG_DEBUG, [&]() -> String256
                       { String256 buf; buf.add(F("(WebServer::registerEndpoint) Response sent (error body too large), payload: '")); buf.add(Text(payload).c_str()); buf.add('\''); return buf; });

            server.sendSingle(payload, response.getCode(), F("application/json"));
            return;
        }

        std::unique_ptr<char[]> bodyBuffer(new (std::nothrow) char[length + 1]);
        if (!bodyBuffer)
        {
            logger.log(LOG_ERROR, F("(WebServer::registerEndpoint) Not enough memory for request body"));
            const auto response = api::ErrorResponse(503, F("Not enough memory to read request body"));
            gson::Str payload = api::webserver::serializeResponse(response);
            logger.log(LOG_DEBUG, [&]() -> String256
                       { String256 buf; buf.add(F("(WebServer::registerEndpoint) Response sent (error no memory), payload: '")); buf.add(Text(payload).c_str()); buf.add('\''); return buf; });

            server.sendSingle(payload, response.getCode(), F("application/json"));
            return;
        }

        const size_t read = reader.readBytes(bodyBuffer.get(), length);
        bodyBuffer[read] = '\0';
        if (read != length)
        {
            logger.log(LOG_WARN, F("(WebServer::registerEndpoint) Incomplete request body"));
            const auto response = api::ErrorResponse(400, F("Request body is incomplete"));
            gson::Str payload = api::webserver::serializeResponse(response);
            logger.log(LOG_DEBUG, [&]() -> String256
                       { String256 buf; buf.add(F("(WebServer::registerEndpoint) Response sent (error incomplete body), payload: '")); buf.add(Text(payload).c_str()); buf.add('\''); return buf; });

            server.sendSingle(payload, response.getCode(), F("application/json"));
            return;
        }

        const Text body(bodyBuffer.get(), read);
        logger.log(LOG_DEBUG, [&]() -> String256
                   { String256 buf; buf.add(F("(WebServer::registerEndpoint) Raw request, body: '")); buf.add(body.c_str()); buf.add('\''); return buf; });

        auto apiRequestPtr = api::parseRequest<ModelRequest>(body.c_str());
        if (apiRequestPtr->isOk())
        {
            logger.log(LOG_DEBUG, F("(WebServer::registerEndpoint) Request parsed successfully"));
            auto *successApiRequestPtr = static_cast<api::SuccessRequest<ModelRequest> *>(apiRequestPtr.get());
            if constexpr (!std::is_void<ModelResponse>::value)
            {
                if constexpr (is_variant<ModelResponse>::value)
                {
                    std::visit([&](auto &&response)
                               {
                                   gson::Str payload = api::webserver::serializeResponse(response);
                                   logger.log(LOG_DEBUG, [&]() -> String256
                                              { String256 buf; buf.add(F("(WebServer::registerEndpoint) Response sent (success), payload: '")); buf.add(Text(payload).c_str()); buf.add('\''); return buf; });
                                   
                                   server.sendSingle(payload, response.getCode(), F("application/json")); },
                               handler(successApiRequestPtr->data()));
                }
                else
                {
                    const auto &response = handler(successApiRequestPtr->data());
                    gson::Str payload = api::webserver::serializeResponse(response);
                    logger.log(LOG_DEBUG, [&]() -> String256
                               { String256 buf; buf.add(F("(WebServer::registerEndpoint) Response sent (success), payload: '")); buf.add(Text(payload).c_str()); buf.add('\''); return buf; });
                    server.sendSingle(payload, response.getCode(), F("application/json"));
                }
            }
            else
            {
                handler(successApiRequestPtr->data());
                logger.log(LOG_INFO, F("(WebServer::registerEndpoint) Request handled successfully"));
                server.send(204);
            }
        }
        else
        {
            auto *errorApiRequstPtr = static_cast<api::ErrorRequest *>(apiRequestPtr.get());
            logger.log(LOG_WARN, [&]() -> String256
                       { String256 buf; buf.add(F("(WebServer::registerEndpoint) Invalid request, error: '")); buf.add(errorApiRequstPtr->message()); buf.add('\''); return buf; });
            const auto response = api::ErrorResponse(400, errorApiRequstPtr->message().c_str());
            gson::Str payload = api::webserver::serializeResponse(response);
            logger.log(LOG_DEBUG, [&]() -> String256
                       { String256 buf; buf.add(F("(WebServer::registerEndpoint) Response sent (parse error), payload: '")); buf.add(Text(payload).c_str()); buf.add('\''); return buf; });
            server.sendSingle(payload, response.getCode(), F("application/json"));
        }
    };
    // routeMasks[uri] |= (128 | (1 << static_cast<uint8_t>(httpMethod)));
    // handlers[{uri, Method::HTTP_OPTIONS}] = [this, uri](ghttp::ServerBase::Request request)
    // {
    //     handleOptions(uri);
    // };
}

template <typename ModelRequest, typename ModelResponse>
void WebServer::registerEndpoint(const char *uri, HTTPMethod httpMethod, EndpointType type, std::function<ModelResponse()> handler)
{
    Endpoint endpoint(uri, httpMethod);
    endpoint.setType(type);

    handlers[endpoint] = [handler, this](ghttp::ServerBase::Request &request)
    {
        if constexpr (!std::is_void<ModelResponse>::value)
        {
            if constexpr (is_variant<ModelResponse>::value)
            {
                std::visit([&](auto &&response)
                           {
                               gson::Str payload = api::webserver::serializeResponse(response);
                               logger.log(LOG_DEBUG, [&]() -> String256
                                          { String256 buf; buf.add(F("(WebServer::registerEndpoint) Response sent (success), payload: '")); buf.add(Text(payload).c_str()); buf.add('\''); return buf; });
                               server.sendSingle(payload, response.getCode(), F("application/json")); },
                           handler());
            }
            else
            {
                const auto &response = handler();
                gson::Str payload = api::webserver::serializeResponse(response);
                logger.log(LOG_DEBUG, [&]() -> String256
                           { String256 buf; buf.add(F("(WebServer::registerEndpoint) Response sent (success), payload: '")); buf.add(Text(payload).c_str()); buf.add('\''); return buf; });
                server.sendSingle(payload, response.getCode(), F("application/json"));
            }
        }
        else
        {
            handler();
            logger.log(LOG_INFO, F("(WebServer::registerEndpoint) Request handled successfully"));
            server.send(204);
        }
    };

    // routeMasks[uri] |= (128 | (1 << static_cast<uint8_t>(httpMethod)));
    // handlers[{uri, Method::HTTP_OPTIONS}] = [this, uri](ghttp::ServerBase::Request request)
    // {
    //     handleOptions(uri);
    // };
}