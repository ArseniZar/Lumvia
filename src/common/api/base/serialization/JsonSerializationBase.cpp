#include "JsonSerializationBase.h"

namespace api::json
{
    gson::Str Serialization::serialization(const std::initializer_list<std::pair<const char *, Field>> &pairs)
    {
        gson::Str j;
        j('{');
        for (const auto &[key, field] : pairs)
        {
            std::visit([&j, key](auto &&arg)
            {
                using T = std::decay_t<decltype(arg)>;
                if constexpr (std::is_same_v<T, std::monostate>) {
                     // ingnore monostate
                }
                else if constexpr (std::is_same_v<T, bool>) {
                    j[key] = arg ? true : false;
                }
                else 
                {
                    j[key] = arg;
                }
            }, field.value);
        }
        j('}');
        return j;
    }
}