#pragma once
#include "WebServer.h"

template <typename ModelRequest, typename ModelResponse>
void WebServer::registerEndpoint(const char *uri, HTTPMethod httpMethod, EndpointType type, std::function<ModelResponse(ModelRequest &)> handler)
{
    static_assert(std::is_same<ModelRequest, api::NoContentRequest>::value || std::is_same<ModelRequest, StreamReader>::value || std::is_base_of<api::webserver::ModelBaseRequest, ModelRequest>::value, "Request must be api::NoContentRequest, StreamReader or inherit from api::webserver::ModelBaseRequest");
    static_assert(!std::is_void<ModelResponse>::value, "Response must not be void, use api::NoContentResponse");

    handlers[{uri, httpMethod}] = {type, [handler, this](ghttp::ServerBase::Request &request)
    {
        api::NoContentRequest noContentRequest;
        std::unique_ptr<api::Request> apiRequestPtr;
        ModelRequest *modelRequest = nullptr;

        if constexpr (std::is_same<ModelRequest, api::NoContentRequest>::value)
        {
            modelRequest = &noContentRequest;
        }
        else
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

            if constexpr (std::is_same<ModelRequest, StreamReader>::value)
            {
                modelRequest = &reader;
            }
            else
            {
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

                apiRequestPtr = api::parseRequest<ModelRequest>(body);
                if (!apiRequestPtr->isOk())
                {
                    auto *errorApiRequstPtr = static_cast<api::ErrorRequest *>(apiRequestPtr.get());
                    logger.log(LOG_WARN, [&]() -> String256
                               { String256 buf; buf.add(F("(WebServer::registerEndpoint) Invalid request, error: '")); buf.add(errorApiRequstPtr->message()); buf.add('\''); return buf; });
                               
                    int code = 400;
                    switch (errorApiRequstPtr->getCode())
                    {
                    case api::json::parse::Error::CODE:
                        code = 400;
                        break;
                    case api::json::validate::Error::CODE:
                        code = 422;
                        break;
                    }

                    const auto response = api::ErrorResponse(code, errorApiRequstPtr->message().c_str());
                    gson::Str payload = api::webserver::serializeResponse(response);
                    logger.log(LOG_DEBUG, [&]() -> String256
                               { String256 buf; buf.add(F("(WebServer::registerEndpoint) Response sent (parse error), payload: '")); buf.add(Text(payload).c_str()); buf.add('\''); return buf; });
                    server.sendSingle(payload, response.getCode(), F("application/json"));
                    return;
                }

                logger.log(LOG_DEBUG, F("(WebServer::registerEndpoint) Request parsed successfully"));
                modelRequest = &static_cast<api::SuccessRequest<ModelRequest> *>(apiRequestPtr.get())->data();
            }
        }

        if constexpr (is_variant<ModelResponse>::value)
        {
            std::visit([&](auto &&response)
                       {
                           if constexpr (std::is_same<std::decay_t<decltype(response)>, api::NoContentResponse>::value)
                           {
                               logger.log(LOG_INFO, F("(WebServer::registerEndpoint) Response sent (no content)"));
                               server.send(response.getCode());
                           }
                           else
                           {
                               gson::Str payload = api::webserver::serializeResponse(response);
                               logger.log(LOG_DEBUG, [&]() -> String256
                                          { String256 buf; buf.add(F("(WebServer::registerEndpoint) Response sent (success), payload: '")); buf.add(Text(payload).c_str()); buf.add('\''); return buf; });
                               server.sendSingle(payload, response.getCode(), F("application/json"));
                           } },
                       handler(*modelRequest));
        }
        else if constexpr (std::is_same<ModelResponse, api::NoContentResponse>::value)
        {
            const auto response = handler(*modelRequest);
            logger.log(LOG_INFO, F("(WebServer::registerEndpoint) Response sent (no content)"));
            server.send(response.getCode());
        }
        else
        {
            const auto &response = handler(*modelRequest);
            gson::Str payload = api::webserver::serializeResponse(response);
            logger.log(LOG_DEBUG, [&]() -> String256
                       { String256 buf; buf.add(F("(WebServer::registerEndpoint) Response sent (success), payload: '")); buf.add(Text(payload).c_str()); buf.add('\''); return buf; });
            server.sendSingle(payload, response.getCode(), F("application/json"));
        }
    }};
    // routeMasks[uri] |= (128 | (1 << static_cast<uint8_t>(httpMethod)));
    // handlers[{uri, Method::HTTP_OPTIONS}] = [this, uri](ghttp::ServerBase::Request request)
    // {
    //     handleOptions(uri);
    // };
}
