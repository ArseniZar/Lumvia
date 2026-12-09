#pragma once
#include "WebServer.h"

template <typename ModelRequest, typename ModelResponse = void>
void WebServer::registerEndpoint(const char *uri, HTTPMethod httpMethod, EndpointType type, std::function<ModelResponse(ModelRequest &)> handler)
{
    static_assert(std::is_base_of<api::webserver::ModelBaseRequest, ModelRequest>::value, "ModelRequest must be inherit from api::webserver::ModelBaseRequest");
    static_assert(std::is_void<ModelResponse>::value || std::is_base_of<api::Response, ModelResponse>::value || is_variant_of_base<api::Response, ModelResponse>::value, "ModelResponse must be void or inherit from api::Response");

    Endpoint endpoint(uri, httpMethod);
    endpoint.setType(type);

    handlers[endpoint] = [handler, this](ghttp::ServerBase::Request request)
    {
        logger.log(LOG_DEBUG, [&]() -> String128
                   { String128 buf; buf.add(F("(WebServer::registerEndpoint) Received request with body.")); return buf; });

        String body = request.body().readString();
        logger.log(LOG_DEBUG, [&]() -> String256
                   { String256 buf; buf.add(F("(WebServer::registerEndpoint) Raw request body: ")); buf.add(body.c_str()); return buf; });

        if (body.isEmpty())
        {
            logger.log(LOG_WARN, [&]() -> String128
                       { String128 buf; buf.add(F("(WebServer::registerEndpoint) Empty request body.")); return buf; });
            const auto response = api::ErrorResponse(400, String256(F("Empty request body")));
            const auto payload = api::serializeResponse(response);
            logger.log(LOG_DEBUG, [&]() -> String256
                       { String256 buf; buf.add(F("(WebServer::registerEndpoint) Response payload (error empty body): ")); buf.add(Text(payload).c_str()); return buf; });

            server.sendSingle(payload, response.getCode(), F("application/json"));
            return;
        }

        auto parseRequest = api::parseRequest<ModelRequest>(body.c_str());
        if (auto *parseRequestSuccess = std::get_if<api::SuccessRequest<ModelRequest>>(&parseRequest))
        {
            if constexpr (!std::is_void<ModelResponse>::value)
            {
                if constexpr (is_variant<ModelResponse>::value)
                {
                    std::visit([&](auto &&response)
                               {
                                   const auto payload = api::serializeResponse(response);
                                   logger.log(LOG_DEBUG, [&]() -> String256
                                              { String256 buf; buf.add(F("(WebServer::registerEndpoint) Response payload (success): ")); buf.add(Text(payload).c_str()); return buf; });
                                   
                                   server.sendSingle(payload, response.getCode(), F("application/json")); },
                               handler(parseRequestSuccess->data));
                }
                else
                {
                    const auto response = handler(parseRequestSuccess->data);
                    const auto payload = api::serializeResponse(response);
                    logger.log(LOG_DEBUG, [&]() -> String256
                               { String256 buf; buf.add(F("(WebServer::registerEndpoint) Response payload (success): ")); buf.add(Text(payload).c_str()); return buf; });
                    server.sendSingle(payload, response.getCode(), F("application/json"));
                }
            }
            else
            {
                handler(parseRequestSuccess->data);
                logger.log(LOG_INFO, [&]() -> String128
                           { String128 buf; buf.add(F("(WebServer::registerEndpoint) Request handled successfully.")); return buf; });
                server.send(204);
            }
        }
        else
        {
            auto &parseRequestError = std::get<api::ErrorRequest>(parseRequest);
            const auto response = api::ErrorResponse(400, parseRequestError.message);
            const auto payload = api::serializeResponse(response);
            logger.log(LOG_DEBUG, [&]() -> String256
                       { String256 buf; buf.add(F("(WebServer::registerEndpoint) Response payload (parse error): ")); buf.add(Text(payload).c_str()); return buf; });
            server.sendSingle(payload, response.getCode(), F("application/json"));
        }
    };
    // routeMasks[uri] |= (128 | (1 << static_cast<uint8_t>(httpMethod)));
    // handlers[{uri, Method::HTTP_OPTIONS}] = [this, uri](ghttp::ServerBase::Request request)
    // {
    //     handleOptions(uri);
    // };
}

template <typename ModelRequest = void, typename ModelResponse = void>
void WebServer::registerEndpoint(const char *uri, HTTPMethod httpMethod, EndpointType type, std::function<ModelResponse()> handler)
{
    static_assert(std::is_void<ModelRequest>::value, "ModelRequest must be void");
    static_assert(std::is_void<ModelResponse>::value || std::is_base_of<api::Response, ModelResponse>::value || is_variant_of_base<api::Response, ModelResponse>::value, "ModelResponse must be void or inherit from api::Response");

    Endpoint endpoint(uri, httpMethod);
    endpoint.setType(type);

    handlers[endpoint] = [handler, this](ghttp::ServerBase::Request request)
    {
        if constexpr (!std::is_void<ModelResponse>::value)
        {
            if constexpr (is_variant<ModelResponse>::value)
            {
                std::visit([&](auto &&response)
                           {
                               const auto payload = api::serializeResponse(response);
                               logger.log(LOG_DEBUG, [&]() -> String256
                                          { String256 buf; buf.add(F("(WebServer::registerEndpoint) Response payload (success): ")); buf.add(Text(payload).c_str()); return buf; });
                               server.sendSingle(payload, response.getCode(), F("application/json")); },
                           handler());
            }
            else
            {
                const auto response = handler();
                const auto payload = api::serializeResponse(response);
                logger.log(LOG_DEBUG, [&]() -> String256
                           { String256 buf; buf.add(F("(WebServer::registerEndpoint) Response payload (success): ")); buf.add(Text(payload).c_str()); return buf; });
                server.sendSingle(payload, response.getCode(), F("application/json"));
            }
        }
        else
        {
            handler();
            logger.log(LOG_INFO, [&]() -> String128
                       { String128 buf; buf.add(F("(WebServer::registerEndpoint) Request handled successfully.")); return buf; });
            server.send(204);
        }
    };

    // routeMasks[uri] |= (128 | (1 << static_cast<uint8_t>(httpMethod)));
    // handlers[{uri, Method::HTTP_OPTIONS}] = [this, uri](ghttp::ServerBase::Request request)
    // {
    //     handleOptions(uri);
    // };
}