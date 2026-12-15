#pragma once
#include "TelegramBot.h"

template <typename ModelRequest, typename ModelResponse>
void TelegramBot::registerCommand(const char *command, CommandType type, std::function<ModelResponse(ModelRequest &)> handler)
{

    static_assert(std::is_base_of<api::telegram::ModelBaseRequest, ModelRequest>::value, "Request must be void or inherit from api::telegram::ModelBaseRequest");

    handlers[command] = {type, [command, handler, this](fb::Update &request)
    {
        logger.log(LOG_DEBUG, F("(TelegramBot::registerCommand) Received request with body"));

        const Text body = request.message().text();
        logger.log(LOG_DEBUG, [&]() -> String256
                   { String256 buf; buf.add(F("(TelegramBot::registerCommand) Raw request, body: '")); buf.add(body.c_str()); buf.add('\''); return buf; });

        if (body.length() == 0)
        {
            logger.log(LOG_WARN, F("(TelegramBot::registerCommand) Empty request body"));
            const auto response = api::ErrorResponse(400, F("Request body is empty"));
            gson::Str payload = api::telegram::serializeResponse(response, api::telegram::ModelBaseResponse(command, mac.getEUI48Str().c_str()));
            logger.log(LOG_DEBUG, [&]() -> String256
                       { String256 buf; buf.add(F("(TelegramBot::registerCommand) Response sent (error empty body), payload: '")); buf.add(Text(payload).c_str()); buf.add('\''); return buf; });
            bot.sendMessage(fb::Message(payload, request.message().chat().id()));
            return;
        }

        auto apiRequestPtr = api::parseRequest<ModelRequest>(body);
        if (apiRequestPtr->isOk())
        {
            logger.log(LOG_DEBUG, F("(TelegramBot::registerCommand) Request parsed successfully"));
            auto *successApiRequestPtr = static_cast<api::SuccessRequest<ModelRequest> *>(apiRequestPtr.get());
            if constexpr (!std::is_void<ModelResponse>::value)
            {
                if constexpr (is_variant<ModelResponse>::value)
                {
                    std::visit([&](auto &&response)
                               {
                                   gson::Str payload = api::telegram::serializeResponse(response);
                                   logger.log(LOG_DEBUG, [&]() -> String256
                                              { String256 buf; buf.add(F("(TelegramBot::registerCommand) Response sent (success), payload: '")); buf.add(Text(payload).c_str()); buf.add('\''); return buf; });
                                   bot.sendMessage(fb::Message(payload, request.message().chat().id())); }, handler(successApiRequestPtr->data()));
                }
                else
                {
                    const auto &response = handler(successApiRequestPtr->data());
                    gson::Str payload = api::telegram::serializeResponse(response);
                    logger.log(LOG_DEBUG, [&]() -> String256
                               { String256 buf; buf.add(F("(TelegramBot::registerCommand) Response sent (success), payload: '")); buf.add(Text(payload).c_str()); buf.add('\''); return buf; });
                    bot.sendMessage(fb::Message(payload, request.message().chat().id()));
                }
            }
            else
            {
                handler(successApiRequestPtr->data());
                logger.log(LOG_INFO, F("(TelegramBot::registerCommand) Request handled successfully"));
            }
        }
        else
        {
            auto *errorApiRequstPtr = static_cast<api::ErrorRequest *>(apiRequestPtr.get());
            logger.log(LOG_WARN, [&]() -> String256
                       { String256 buf; buf.add(F("(TelegramBot::registerCommand) Invalid request, error: '")); buf.add(errorApiRequstPtr->message()); buf.add('\''); return buf; });
            const auto response = api::ErrorResponse(400, errorApiRequstPtr->message().c_str());
            gson::Str payload = api::telegram::serializeResponse(response, api::telegram::ModelBaseResponse(command, mac.getEUI48Str().c_str()));
            logger.log(LOG_DEBUG, [&]() -> String256
                       { String256 buf; buf.add(F("(TelegramBot::registerCommand) Response sent (parse error), payload: '")); buf.add(Text(payload).c_str()); buf.add('\''); return buf; });
            bot.sendMessage(fb::Message(payload, request.message().chat().id()));
        }
    }};
}

template <typename ModelRequest, typename ModelResponse>
void TelegramBot::registerCommand(const char *command, CommandType type, std::function<ModelResponse()> handler)
{
    handlers[command] = {type, [handler, this](fb::Update &request)
    {
        if constexpr (!std::is_void<ModelResponse>::value)
        {
            if constexpr (is_variant<ModelResponse>::value)
            {
                std::visit([&](auto &&response)
                           {
                               gson::Str payload = api::telegram::serializeResponse(response);
                               logger.log(LOG_DEBUG, [&]() -> String256
                                          { String256 buf; buf.add(F("(TelegramBot::registerCommand) Response sent (success), payload: '")); buf.add(Text(payload).c_str()); buf.add('\''); return buf; });
                               bot.sendMessage(fb::Message(payload, request.message().chat().id())); },
                           handler());
            }
            else
            {
                const auto &response = handler();
                gson::Str payload = api::telegram::serializeResponse(response);
                logger.log(LOG_DEBUG, [&]() -> String256
                           { String256 buf; buf.add(F("(TelegramBot::registerCommand) Response sent (success), payload: '")); buf.add(Text(payload).c_str()); buf.add('\''); return buf; });
                bot.sendMessage(fb::Message(payload, request.message().chat().id()));
            }
        }
        else
        {
            handler();
            logger.log(LOG_INFO, F("(TelegramBot::registerCommand) Request handled successfully"));
        }
    }};
}