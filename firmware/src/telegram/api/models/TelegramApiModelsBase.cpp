#include "TelegramApiModelsBase.h"

namespace api::telegram
{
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
        return json::serialization::serialization({JSON_FIELD(*this, command),
                                                   JSON_FIELD(*this, id)});
    }
} 