#include "TelegramApiModelsBase.h"

namespace api::telegram
{
    namespace ModelsBaseRequestResponceKey
    {
        constexpr const char *COMMAND = "command";
        constexpr const char *ID = "id";
    }

    /* ================================================ ModelBaseRequest ================================================*/

    std::unique_ptr<json::parse::Result> ModelBaseRequest::fromJson(const gson::Entry &json)
    {
        auto success = std::make_unique<json::parse::Success<ModelBaseRequest>>();
        ModelBaseRequest &request = success->result;

        auto error = json::parse::parse(json, {JSON_FIELD(request, command),
                                               JSON_FIELD(request, id)});
        if (error)
        {
            return error;
        }
        return success;
    }

    /* ================================================ ModelBaseResponse ===============================================*/

    ModelBaseResponse::ModelBaseResponse(const char *command, const char *id) : command(command), id(id) {}

    gson::Str ModelBaseResponse::toJson() const
    {
        using namespace ModelsBaseRequestResponceKey;
        return json::serialization::serialization({{COMMAND,{command}},
                                                   {ID,{id}}});
    }
} 