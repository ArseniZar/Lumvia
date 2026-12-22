#include "common/api/json/validate/JsonValidate.h"

namespace api::json::validate
{
    std::unique_ptr<Result> validate(std::initializer_list<std::pair<const char *, Rule>> rules)
    {
        for (const auto &[name, rule] : rules)
        {
            if (!rule.check())
            {
                auto error = std::make_unique<Error>(F("Field '"));
                error->message.add(name);
                error->message.add(F("' "));
                error->message.add(rule.message);
                return error;
            }
        }
        return std::make_unique<Success>();
    }
}
