#include "TelegramApiModelsBase.h"

namespace api::telegram
{
    namespace ModelsBaseRequestResponceKey
    {
        constexpr const char *COMMAND = "command";
        constexpr const char *ID = "id";
    }

    /* ================================================ ModelBaseRequest ================================================*/

    ModelBaseRequest::ModelBaseRequest(const ModelBaseRequest &base) : command(base.command), id(base.id) {}
    ModelBaseRequest::ModelBaseRequest(ModelBaseRequest &&base) : command(std::move(base.command)), id(base.id) {}
    ModelBaseRequest::ModelBaseRequest(const char *command, const char *id) : command(command), id(id) {}

    std::variant<json::ParseSuccess<ModelBaseRequest>, json::ParseError> ModelBaseRequest::fromJson(const gson::Entry &json)
    {
        using namespace ModelsBaseRequestResponceKey;
        static const std::map<const char *, json::parse::Field, StrCompare> keys = {
            {COMMAND, {json::ValueType::String32}},
            {ID, {json::ValueType::String18}}};

        auto parseBase = json::parse::parse(json, keys);
        if (auto *parseBaseError = std::get_if<json::ParseError>(&parseBase))
        {
            return *parseBaseError;
        }

        auto &parseBaseSuccess = std::get<json::ParseSuccess<std::map<const char *, json::Value, StrCompare>>>(parseBase);

        const String32 &command = std::get<String32>(parseBaseSuccess.result[COMMAND]);
        const StringN<18> &id = std::get<StringN<18>>(parseBaseSuccess.result[ID]);

        return json::ParseSuccess<ModelBaseRequest>(ModelBaseRequest(command.c_str(), id.c_str()));
    }

    /* ================================================ ModelBaseResponse ===============================================*/

    ModelBaseResponse::ModelBaseResponse(ModelBaseResponse &&base) : command(std::move(base.command)), id(base.id) {}
    ModelBaseResponse::ModelBaseResponse(ModelBaseRequest &&base) : command(std::move(base.command)), id(base.id) {}
    ModelBaseResponse::ModelBaseResponse(const ModelBaseResponse &base) : command(base.command), id(base.id) {}
    ModelBaseResponse::ModelBaseResponse(const ModelBaseRequest &base) : command(base.command), id(base.id) {}
    ModelBaseResponse::ModelBaseResponse(const char *command, const char *id) : command(command), id(id) {}

    gson::Str ModelBaseResponse::toJson() const
    {
        using namespace ModelsBaseRequestResponceKey;
        std::initializer_list<std::pair<const char *, json::serialization::Field>> pairs = {
            {COMMAND, {command}},
            {ID, {id}}};
        return json::serialization::serialization(pairs);
    }
}