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
            auto error = std::make_unique<json::parse::Error>(F("Invalid JSON at position "));
            error->message.add(parser.errorIndex());
            error->message.add(F(": "));
            error->message.add(parser.readError());
            return std::make_unique<ErrorRequest>(std::move(error));
        }

        const gson::Entry json = parser.getByIndex(0);
        if (!json.valid())
        {
            return std::make_unique<ErrorRequest>(std::make_unique<json::parse::Error>(F("Request body is empty")));
        }

        std::unique_ptr<json::parse::Result> parsed = T::fromJson(json);
        if (!parsed->isOk())
        {
            std::unique_ptr<json::parse::Error> error(static_cast<json::parse::Error *>(parsed.release()));
            return std::make_unique<ErrorRequest>(std::move(error));
        }

        std::unique_ptr<json::parse::Success<T>> success(static_cast<json::parse::Success<T> *>(parsed.release()));
        return std::make_unique<SuccessRequest<T>>(std::move(success));
    }
}
