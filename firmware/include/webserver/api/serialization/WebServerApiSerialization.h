#pragma once
#ifndef WEBSERVER_API_SERIALIZATION_H
#define WEBSERVER_API_SERIALIZATION_H

#include <Arduino.h>
#include <GSON.h>

#include "common/api/models/ApiResponse.h"

namespace api::webserver
{
    template <typename T>
    gson::Str serializeResponse(const SuccessResponse<T> &response);
    gson::Str serializeResponse(const ErrorResponse &response);
}

#include "WebServerApiSerialization.tpp"

#endif // WEBSERVER_API_SERIALIZATION_H
