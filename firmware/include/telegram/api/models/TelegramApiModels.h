#pragma once
#ifndef TELEGRAM_API_MODELS_H
#define TELEGRAM_API_MODELS_H

#include <Arduino.h>

#include "TelegramApiModelsBase.h"

namespace api::telegram
{
    /*===================================== UpdateLedDevice =======================================================*/

    class UpdateLedDeviceRequest final : public ModelBaseRequest
    {
    public:
        StringN<8> color;
        bool status;
        static std::unique_ptr<json::parse::Result> fromJson(const gson::Entry &json);
        std::unique_ptr<json::validate::Result> validate() const;
    };

    /*===================================== UpdateNameLedDevice ===================================================*/

    class UpdateNameLedDeviceRequest final : public ModelBaseRequest
    {
    public:
        String32 name;
        static std::unique_ptr<json::parse::Result> fromJson(const gson::Entry &json);
        std::unique_ptr<json::validate::Result> validate() const;
    };

    /*===================================== GetInfoLedDevice =========================================================*/

    class GetInfoLedDeviceResponse final : public ModelBaseResponse
    {
    public:
        String32 name;
        String32 mdnsName;
        GetInfoLedDeviceResponse(const char *name, const char *mdnsName,  ModelBaseResponse &&base);
        gson::Str toJson() const;
    };

    /*===================================== GetLedDevice =========================================================*/

    class GetStateLedDeviceResponse final : public ModelBaseResponse
    {
    public:
        StringN<8> color;
        bool status;
        String32 name;
        String32 mdnsName;
        GetStateLedDeviceResponse(const char *color, const bool status, const char *name, const char *mdnsName, ModelBaseResponse &&base);
        gson::Str toJson() const;
    };
    /*===================================== ************ =========================================================*/
}

#endif // LED_DEVICE_MODELS_H