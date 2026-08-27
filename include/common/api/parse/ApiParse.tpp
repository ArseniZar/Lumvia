#pragma once
#include "ApiParse.h"

namespace api
{
    namespace details
    {
        inline std::variant<gson::Entry, ErrorRequest> parseRawData(const char *message)
        {
            gson::Parser parser;
            parser.parse(message);

            if (parser.hasError())
            {
                String256 buf;
                buf.add(F("[ERROR] | [ApiParse::parseRawData] | [ParseError] | at index "));
                buf.add(parser.errorIndex());
                buf.add(F(": "));
                buf.add(parser.readError());
                return ErrorRequest(buf);
            }

            const gson::Entry &json = parser.get(F("data"));
            if (!json.valid())
            {
                return ErrorRequest(String256(F("[ERROR] | [ApiParse::parseRawData] | [MissingData] | expected key 'data' not found")));
            }

            return json;
        }
    }

    template <typename T>
    std::variant<SuccessRequest<T>, ErrorRequest> parseRequest(const char *message)
    {

        auto parseRawDataResult = details::parseRawData(message);
        if (auto *parseRawDataError = std::get_if<ErrorRequest>(&parseRawDataResult))
        {
            return *parseRawDataError;
        }
        const gson::Entry &json = std::get<gson::Entry>(parseRawDataResult);

        auto parseModel = T::fromJson(json);
        if (auto *parseModelError = std::get_if<json::ParseError>(&parseModel))
        {
            return ErrorRequest(std::move(parseModelError->message));
        }

        auto &parseModelSuccess = std::get<json::ParseSuccess<T>>(parseModel);
        return SuccessRequest<T>(std::move(parseModelSuccess.result));
    }
}
