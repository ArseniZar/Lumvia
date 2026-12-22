#include "TelegramBot.h"

TelegramBot::TelegramBot(Logger &logger, const MacAddress &mac) : logger(logger), bot(TELEGRAM_BOT_TOKEN), mac(mac), limitMessage(TELEGRAM_LIMIT_MESSAGE), periodUpdate(TELEGRAM_PERIOD_UPDATE) {}

TelegramBot &TelegramBot::init(Logger &logger, const MacAddress &mac)
{
    static TelegramBot instance(logger, mac);
    return instance;
}

void TelegramBot::begin()
{
    bot.setLimit(limitMessage);
    bot.setPollMode(fb::Poll::Long, periodUpdate);
    bot.updates.set(fb::Updates::Type::Message | fb::Updates::Type::ChannelPost);
    bot.skipUpdates();
    bot.onUpdate([this](fb::Update &request)
                 { this->handleUpdateMsg(request); });
}

void TelegramBot::handleUpdateMsg(fb::Update &request)
{
    auto apiRequestBasePtr = api::parseRequest<api::telegram::ModelBaseRequest>(request.message().text());
    if (apiRequestBasePtr->isOk())
    {
        auto *successApiRequestBasePtr = static_cast<api::SuccessRequest<api::telegram::ModelBaseRequest> *>(apiRequestBasePtr.get());
        String32 parseCommand = std::move(successApiRequestBasePtr->data().command);
        StringN<18> targetMac = std::move(successApiRequestBasePtr->data().id);

        logger.log(LOG_INFO, [&]() -> String256
                   { String256 buf;
                        buf.add(F("(TelegramBot::handleUpdateMsg) Request parsed, command: '"));
                        buf.add(parseCommand.c_str());
                        buf.add(F("', targetMac: '"));
                        buf.add(targetMac);
                        buf.add('\'');
                        return buf; });

        logger.log(LOG_DEBUG, [&]() -> String256
                   { String256 buf;
                        buf.add(F("(TelegramBot::handleUpdateMsg) Checking target device, mac: '"));
                        buf.add(mac.getEUI48Str());
                        buf.add(F("', targetMac: '"));
                        buf.add(targetMac);
                        buf.add('\'');
                        return buf; });

        const bool isUnicast = mac.equals(targetMac.c_str());
        const bool isBroadcast = MacAddress(targetMac.c_str()).isBroadcast();

        if (isUnicast || isBroadcast)
        {
            auto it = handlers.find(parseCommand.c_str());
            if (it == handlers.end())
            {
                this->handleNotFound(parseCommand, targetMac, request);
                return;
            }

            bool allowed = false;
            switch (it->second.type)
            {
            case CommandType::Unicast:
                allowed = isUnicast;
                break;
            case CommandType::Broadcast:
                allowed = isBroadcast;
                break;
            case CommandType::Any:
                allowed = true;
                break;
            }

            if (allowed)
            {
                it->second.handler(request);
            }
            else
            {
                logger.log(LOG_INFO, [&]() -> String256
                           { String256 buf;
                                buf.add(F("(TelegramBot::handleUpdateMsg) Command not allowed for this addressing, command: '"));
                                buf.add(parseCommand.c_str());
                                buf.add(F("', targetMac: '"));
                                buf.add(targetMac);
                                buf.add('\'');
                                return buf; });
            }
        }
        else
        {

            logger.log(LOG_INFO, [&]() -> String256
                       { String256 buf;
                            buf.add(F("(TelegramBot::handleUpdateMsg) Command is not intended for this device, command: '"));
                            buf.add(parseCommand.c_str());
                            buf.add(F("', mac: '"));
                            buf.add(mac.getEUI48Str());
                            buf.add(F("', targetMac: '"));
                            buf.add(targetMac);
                            buf.add('\'');
                            return buf; });
        }
    }
    else
    {
        auto *errorApiRequestBasePtr = static_cast<api::ErrorRequest *>(apiRequestBasePtr.get());

        logger.log(LOG_DEBUG, [&]() -> String256
                   { String256 buf;
                        buf.add(F("(TelegramBot::handleUpdateMsg) Message ignored, not a command: '"));
                        buf.add(errorApiRequestBasePtr->message());
                        buf.add('\'');
                        return buf; });
    }
}

void TelegramBot::handleNotFound(String32 parseCommand, StringN<18> targetMac, fb::Update &request)
{
    logger.log(LOG_WARN, [&]() -> String128
               {String128 buf; buf.add(F("(TelegramBot::handleNotFound) Resource not found, command: '")); buf.add(parseCommand.c_str()); buf.add(F("', targetMac: '")); buf.add(targetMac); buf.add('\''); return buf; });
    String64 message(F("Unknown command '"));
    message.add(parseCommand.c_str());
    message.add('\'');
    const auto responce = api::ErrorResponse(404, message.c_str());
    const gson::Str payload = api::telegram::serializeResponse(responce, api::telegram::ModelBaseResponse(parseCommand.c_str(), mac.getEUI48Str().c_str()));
    logger.log(LOG_DEBUG, [&]() -> String128
               {String128 buf; buf.add(F("(TelegramBot::handleNotFound) Response sent, payload: '")); buf.add(Text(payload).c_str()); buf.add('\''); return buf; });
    bot.sendMessage(fb::Message(payload, request.message().chat().id()));
}

void TelegramBot::setLimitMessage(uint8_t limitMessage)
{
    this->limitMessage = limitMessage;
    bot.setLimit(limitMessage);
}

void TelegramBot::setPeriodUpdate(uint16_t periodUpdate)
{
    this->periodUpdate = periodUpdate;
    bot.setPollMode(bot.getPollMode(), periodUpdate);
}

void TelegramBot::setToken(const char *token)
{
    bot.setToken(token);
}

void TelegramBot::applyConfig(const TelegramBotConfig &config)
{
    if (bot.getToken() != config.token.c_str())
    {
        setToken(config.token.c_str());
        logger.log(LOG_DEBUG, F("(TelegramBot::applyConfig) Updated: token"));
    }
    else
    {
        logger.log(LOG_DEBUG, F("(TelegramBot::applyConfig) Unchanged: token"));
    }

    if (limitMessage != config.limitMessage)
    {
        setLimitMessage(config.limitMessage);
        logger.log(LOG_DEBUG, F("(TelegramBot::applyConfig) Updated: limitMessage"));
    }
    else
    {
        logger.log(LOG_DEBUG, F("(TelegramBot::applyConfig) Unchanged: limitMessage"));
    }

    if (periodUpdate != config.periodUpdate)
    {
        setPeriodUpdate(config.periodUpdate);
        logger.log(LOG_DEBUG, F("(TelegramBot::applyConfig) Updated: periodUpdate"));
    }
    else
    {
        logger.log(LOG_DEBUG, F("(TelegramBot::applyConfig) Unchanged: periodUpdate"));
    }
}

uint8_t TelegramBot::getLimitMessage() const
{

    return limitMessage;
}

const char *TelegramBot::getToken() const
{
    return const_cast<FastBot2 &>(bot).getToken().c_str();
}

uint16_t TelegramBot::getPeriodUpdate() const
{
    return periodUpdate;
}

bool TelegramBot::tick()
{

    return bot.tick();
}