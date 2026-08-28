#pragma once
#include "TelegramBot.h"

template <typename ModelRequest, typename ModelResponse = void>
void TelegramBot::registerCommand(const char *command, std::function<ModelResponse(ModelRequest &)> handler)
{

    static_assert(std::is_base_of<api::telegram::ModelBaseRequest, ModelRequest>::value, "ModelRequest must be void or inherit from api::telegram::ModelBaseRequest");
    static_assert(std::is_void<ModelResponse>::value || std::is_base_of<api::Response, ModelResponse>::value || is_variant_of_base<api::Response, ModelResponse>::value, "ModelResponse must be void or inherit from api::telegram::ModelBaseResponse");

    handlers[command] = [handler, this](fb::Update &request)
    {
        logger.log(LOG_DEBUG, [&]() -> String128
                   { String128 buf; buf.add(F("(TelegramBot::registerCommand) Received request with body.")); return buf; });

        String body = String(request.message().text().c_str());
        logger.log(LOG_DEBUG, [&]() -> String256
                   { String256 buf; buf.add(F("(TelegramBot::registerCommand) Raw request body: ")); buf.add(body.c_str()); return buf; });

        if (body.isEmpty())
        {
            logger.log(LOG_WARN, [&]() -> String128
                       { String128 buf; buf.add(F("(TelegramBot::registerCommand) Empty request body.")); return buf; });
            const auto response = api::ErrorResponse(400, String32(F("Empty request body")));
            gson::Str payload = api::serializeResponse(response);
            logger.log(LOG_DEBUG, [&]() -> String256
                       { String256 buf; buf.add(F("(TelegramBot::registerCommand) Response payload (error empty body): ")); buf.add(Text(payload).c_str()); return buf; });
            bot.sendMessage(fb::Message(std::move(payload), request.message().chat().id()));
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
                                   String payload = api::serializeResponse(response);
                                   logger.log(LOG_DEBUG, [&]() -> String256
                                              { String256 buf; buf.add(F("(TelegramBot::registerCommand) Response payload (success): ")); buf.add(Text(payload).c_str()); return buf; });
                                   bot.sendMessage(fb::Message(std::move(payload), request.message().chat().id())); }, handler(parseRequestSuccess->data));
                }
                else
                {
                    const auto &response = handler(parseRequestSuccess->data);
                    gson::Str payload = api::serializeResponse(response);
                    logger.log(LOG_DEBUG, [&]() -> String256
                               { String256 buf; buf.add(F("(TelegramBot::registerCommand) Response payload (success): ")); buf.add(Text(payload).c_str()); return buf; });
                    bot.sendMessage(fb::Message(std::move(payload), request.message().chat().id()));
                }
            }
            else
            {
                handler(parseRequestSuccess->data);
                logger.log(LOG_INFO, [&]() -> String128
                           { String128 buf; buf.add(F("(TelegramBot::registerCommand) Request handled successfully.")); return buf; });
            }
        }
        else
        {
            auto &parseRequestError = std::get<api::ErrorRequest>(parseRequest);
            const auto response = api::ErrorResponse(400, parseRequestError.message);
            gson::Str payload = api::serializeResponse(response);
            logger.log(LOG_DEBUG, [&]() -> String256
                       { String256 buf; buf.add(F("(TelegramBot::registerCommand) Response payload (parse error): ")); buf.add(Text(payload).c_str()); return buf; });
            bot.sendMessage(fb::Message(std::move(payload), request.message().chat().id()));
        }
    };
}

template <typename ModelRequest = void, typename ModelResponse = void>
void TelegramBot::registerCommand(const char *command, std::function<ModelResponse()> handler)
{
    static_assert(std::is_void<ModelRequest>::value, "ModelRequest must be void");
    static_assert(std::is_void<ModelResponse>::value || std::is_base_of<api::Response, ModelResponse>::value || is_variant_of_base<api::Response, ModelResponse>::value, "ModelResponse must be void or inherit from api::Response");

    handlers[command] = [handler, this](fb::Update &request)
    {
        if constexpr (!std::is_void<ModelResponse>::value)
        {
            if constexpr (is_variant<ModelResponse>::value)
            {
                std::visit([&](auto &&response)
                           {
                               String payload = api::serializeResponse(response);
                               logger.log(LOG_DEBUG, [&]() -> String256
                                          { String256 buf; buf.add(F("(TelegramBot::registerCommand) Response payload (success): ")); buf.add(Text(payload).c_str()); return buf; });
                               bot.sendMessage(fb::Message(std::move(payload), request.message().chat().id())); },
                           handler());
            }
            else
            {
                const auto &response = handler();
                gson::Str payload = api::serializeResponse(response);
                logger.log(LOG_DEBUG, [&]() -> String256
                           { String256 buf; buf.add(F("(TelegramBot::registerCommand) Response payload (success): ")); buf.add(Text(payload).c_str()); return buf; });
                bot.sendMessage(fb::Message(std::move(payload), request.message().chat().id()));
            }
        }
        else
        {
            handler();
            logger.log(LOG_INFO, [&]() -> String128
                       { String128 buf; buf.add(F("(TelegramBot::registerCommand) Request handled successfully.")); return buf; });
        }
    };
}