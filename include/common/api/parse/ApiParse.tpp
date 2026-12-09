#pragma once
#include "ApiParse.h"

namespace api
{
    template <typename T>
    std::variant<SuccessRequest<T>, ErrorRequest> parseRequest(const char *message)
    {
        // parser must outlive json: gson::Entry points into parser's internal storage
        gson::Parser parser;
        parser.parse(message);

        if (parser.hasError())
        {
            String256 buf;
            buf.add(F("[ERROR] | [ApiParse::parseRequest] | [ParseError] | at index "));
            buf.add(parser.errorIndex());
            buf.add(F(": "));
            buf.add(parser.readError());
            return ErrorRequest(buf);
        }

        const gson::Entry json = parser.get(F("data"));
        if (!json.valid())
        {
            return ErrorRequest(String256(F("[ERROR] | [ApiParse::parseRequest] | [MissingData] | expected key 'data' not found")));
        }

        auto parseModel = T::fromJson(json);
        if (auto *parseModelError = std::get_if<json::ParseError>(&parseModel))
        {
            return ErrorRequest(std::move(parseModelError->message));
        }

        auto &parseModelSuccess = std::get<json::ParseSuccess<T>>(parseModel);
        return SuccessRequest<T>(std::move(parseModelSuccess.result));
    }
}
