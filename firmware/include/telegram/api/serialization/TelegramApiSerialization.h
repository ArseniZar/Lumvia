#pragma once
#ifndef TELEGRAM_API_SERIALIZATION_H
#define TELEGRAM_API_SERIALIZATION_H

#include <Arduino.h>
#include <GSON.h>

#include "common/api/models/ApiResponse.h"
#include "TelegramApiModelsBase.h"

namespace api::telegram
{
    template <typename T>
    gson::Str serializeResponse(const SuccessResponse<T> &response);
    gson::Str serializeResponse(const ErrorResponse &response, const ModelBaseResponse &base);
}

#include "TelegramApiSerialization.tpp"

#endif // TELEGRAM_API_SERIALIZATION_H
