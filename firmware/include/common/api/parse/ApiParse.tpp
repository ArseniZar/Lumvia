#pragma once
#include "ApiParse.h"

namespace api
{

    template <typename T>
    std::unique_ptr<Request> parseRequest(const char *message)
    {

        gson::Parser parser;
        parser.parse(message);

        if (parser.hasError())
        {
            String256 buf;
            buf.add(F("Invalid JSON at position "));
            buf.add(parser.errorIndex());
            buf.add(F(": "));
            buf.add(json::readParseError(parser.getError()));
            return std::make_unique<ErrorRequest>(buf);
        }
        
        const gson::Entry json = parser.getByIndex(0);
        if (!json.valid())
        {
            return std::make_unique<ErrorRequest>(String256(F("Request body is empty")));
        }

        auto parsePtr = T::fromJson(json);
        if (!parsePtr->isOk())
        {
            json::Error *errorPtr = static_cast<json::Error *>(parsePtr.get());
            return std::make_unique<ErrorRequest>(errorPtr->message);
        }

        json::ParseSuccess<T> *successPtr = static_cast<json::ParseSuccess<T> *>(parsePtr.get());
        return std::make_unique<SuccessRequest<T>>(std::move(successPtr->result));
    }
}
