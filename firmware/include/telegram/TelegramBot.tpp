#pragma once
#include "TelegramBot.h"

template <typename ModelRequest, typename ModelResponse>
void TelegramBot::registerCommand(const char *command, CommandType type, std::function<ModelResponse(ModelRequest &)> handler)
{
    static_assert(std::is_same<ModelRequest, api::NoContentRequest>::value || std::is_base_of<api::telegram::ModelBaseRequest, ModelRequest>::value, "Request must be api::NoContentRequest or inherit from api::telegram::ModelBaseRequest");
    static_assert(!std::is_void<ModelResponse>::value, "Response must not be void, use api::NoContentResponse");

    handlers[command] = {type, [command, handler, this](fb::Update &request)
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

            apiRequestPtr = api::parseRequest<ModelRequest>(body);
            if (!apiRequestPtr->isOk())
            {
                auto *errorApiRequstPtr = static_cast<api::ErrorRequest *>(apiRequestPtr.get());
                logger.log(LOG_WARN, [&]() -> String256
                           { String256 buf; buf.add(F("(TelegramBot::registerCommand) Invalid request, error: '")); buf.add(errorApiRequstPtr->message()); buf.add('\''); return buf; });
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
                gson::Str payload = api::telegram::serializeResponse(response, api::telegram::ModelBaseResponse(command, mac.getEUI48Str().c_str()));
                logger.log(LOG_DEBUG, [&]() -> String256
                           { String256 buf; buf.add(F("(TelegramBot::registerCommand) Response sent (parse error), payload: '")); buf.add(Text(payload).c_str()); buf.add('\''); return buf; });
                bot.sendMessage(fb::Message(payload, request.message().chat().id()));
                return;
            }

            logger.log(LOG_DEBUG, F("(TelegramBot::registerCommand) Request parsed successfully"));
            modelRequest = &static_cast<api::SuccessRequest<ModelRequest> *>(apiRequestPtr.get())->data();
        }

        if constexpr (is_variant<ModelResponse>::value)
        {
            std::visit([&](auto &&response)
                       {
                           if constexpr (std::is_same<std::decay_t<decltype(response)>, api::NoContentResponse>::value)
                           {
                               logger.log(LOG_INFO, F("(TelegramBot::registerCommand) Request handled successfully"));
                           }
                           else
                           {
                               gson::Str payload = api::telegram::serializeResponse(response);
                               logger.log(LOG_DEBUG, [&]() -> String256
                                          { String256 buf; buf.add(F("(TelegramBot::registerCommand) Response sent (success), payload: '")); buf.add(Text(payload).c_str()); buf.add('\''); return buf; });
                               bot.sendMessage(fb::Message(payload, request.message().chat().id()));
                           } },
                       handler(*modelRequest));
        }
        else if constexpr (std::is_same<ModelResponse, api::NoContentResponse>::value)
        {
            handler(*modelRequest);
            logger.log(LOG_INFO, F("(TelegramBot::registerCommand) Request handled successfully"));
        }
        else
        {
            const auto &response = handler(*modelRequest);
            gson::Str payload = api::telegram::serializeResponse(response);
            logger.log(LOG_DEBUG, [&]() -> String256
                       { String256 buf; buf.add(F("(TelegramBot::registerCommand) Response sent (success), payload: '")); buf.add(Text(payload).c_str()); buf.add('\''); return buf; });
            bot.sendMessage(fb::Message(payload, request.message().chat().id()));
        }
    }};
}
