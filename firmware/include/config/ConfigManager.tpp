#pragma once
#include "ConfigManager.h"

template <typename Config, typename RuntimeConfig>
ConfigPair<Config, RuntimeConfig>::ConfigPair() : config(Config::fromDefault()), storage(RuntimeConfig::PATH, RuntimeConfig::KEY) {}

template <typename... Configs, typename... RuntimeConfigs>
ConfigManager<ConfigPair<Configs, RuntimeConfigs>...> &ConfigManager<ConfigPair<Configs, RuntimeConfigs>...>::init(Logger &logger)
{
    static ConfigManager instance(logger);
    return instance;
}

template <typename... Configs, typename... RuntimeConfigs>
ConfigManager<ConfigPair<Configs, RuntimeConfigs>...>::ConfigManager(Logger &logger) : logger(logger), configs() {}

template <typename... Configs, typename... RuntimeConfigs>
void ConfigManager<ConfigPair<Configs, RuntimeConfigs>...>::begin()
{
    logger.log(LOG_INFO, F("(ConfigManager::begin) Initializing configuration storage..."));

    std::apply([](auto &...configPairs)
               { (([](auto &configPair)
                   { configPair.storage.begin(); }(configPairs)),
                  ...); }, configs);
    load();

    logger.log(LOG_INFO, F("(ConfigManager::begin) Configuration initialized"));
}

template <typename... Configs, typename... RuntimeConfigs>
void ConfigManager<ConfigPair<Configs, RuntimeConfigs>...>::load()
{
    std::apply([this](auto &...configs)
               { (([this](auto &configPair)
                   {
                        configPair.config = configPair.storage.readData();
                        if (!configPair.storage.isLoaded())
                        {
                            configPair.config = decltype(configPair.config)::fromDefault();
                            configPair.storage.writeData(configPair.config);
                            logger.log(LOG_WARN, [&]() -> String256
                                        { String256 buf; buf = F("(ConfigManager::load) No stored config found, using defaults and saving, config: '"); buf.add(decltype(configPair.config)::TYPE_NAME); buf.add('\''); return buf; });
                        }
                        logger.log(LOG_INFO, [&]() -> String256
                                    { String256 buf; buf = F("(ConfigManager::load) Config loaded from storage, config: '"); buf.add(decltype(configPair.config)::TYPE_NAME); buf.add('\''); return buf; }); }(configs)),
                  ...); }, configs);
}

template <typename... Configs, typename... RuntimeConfigs>
void ConfigManager<ConfigPair<Configs, RuntimeConfigs>...>::save()
{
    // logger.log(LOG_INFO, F("(ConfigManager::save) Saving all configuration sections to storage..."));

    std::apply([this](auto &...configs)
               { (([this](auto &configPair)
                   { if(!(configPair.config == configPair.storage.getData())) 
                    {
                        configPair.storage.writeData(configPair.config);
                        logger.log(LOG_INFO, [&]() -> String256
                                            { String256 buf; buf = F("(ConfigManager::save) Saving config to storage, config: '"); buf.add(decltype(configPair.config)::TYPE_NAME); buf.add('\''); return buf; });
                    }
                    else
                    {
                        logger.log(LOG_DEBUG, [&]() -> String256
                                    { String256 buf; buf = F("(ConfigManager::save) No changes, skipping save, config: '"); buf.add(decltype(configPair.config)::TYPE_NAME); buf.add('\''); return buf; }); 
                    } }(configs)),
                  ...); }, configs);

    // logger.log(LOG_DEBUG, F("(ConfigManager::save) All configuration sections saved"));
}

template <typename... Configs, typename... RuntimeConfigs>
void ConfigManager<ConfigPair<Configs, RuntimeConfigs>...>::reset()
{
    std::apply([](auto &...configs)
               { (([](auto &configPair)
                   { configPair.config = decltype(configPair.config)::fromDefault(); }(configs)),
                  ...); }, configs);

    logger.log(LOG_WARN, F("(ConfigManager::reset) All configuration sections reset to defaults"));
}

template <typename... Configs, typename... RuntimeConfigs>
template <typename Config>
const Config &ConfigManager<ConfigPair<Configs, RuntimeConfigs>...>::getConfig() const
{
    static_assert(has_type_in_tuple_with_pair<Config, decltype(configs)>::value, "(ConfigManager::getConfig): Config must be one of the Config types in ConfigManager");

    const Config *result = nullptr;
    std::apply([&result](auto &...configs)
               { (([&result](auto &configPair)
                   {
                        if constexpr (std::is_same_v<decltype(configPair.config), Config>)
                        {
                            if (!result)
                            {
                                result = &configPair.config;
                            }
                        } }(configs)),
                  ...); }, configs);

    return *result;
}

template <typename... Configs, typename... RuntimeConfigs>
template <typename Config>
void ConfigManager<ConfigPair<Configs, RuntimeConfigs>...>::updateConfig(const Config &config)
{
    static_assert(has_type_in_tuple_with_pair<Config, decltype(configs)>::value, "(ConfigManager::updateConfig): Config must be one of the Config types in ConfigManager");

    std::apply([this, &config](auto &...configs)
               { (([this, &config](auto &configPair)
                   {
                        if constexpr (std::is_same_v<decltype(configPair.config), Config>)
                        {
                            configPair.config = config;
                            logger.log(LOG_DEBUG, [&]() -> String256
                                        { String256 buf; buf = F("(ConfigManager::updateConfig) Config updated from argument, config: '"); buf.add(decltype(configPair.config)::TYPE_NAME); buf.add('\''); return buf; });
                        } }(configs)),
                  ...); }, configs);
}

template <typename... Configs, typename... RuntimeConfigs>
template <typename Config>
void ConfigManager<ConfigPair<Configs, RuntimeConfigs>...>::saveConfig()
{
    static_assert(has_type_in_tuple_with_pair<Config, decltype(configs)>::value, "(ConfigManager::saveConfig): Config must be one of the Config types in ConfigManager");
    std::apply([this](auto &...configs)
               { (([this](auto &configPair)
                   {
                        if constexpr (std::is_same_v<decltype(configPair.config), Config>)
                        {   
                            if(!(configPair.config == configPair.storage.getData())) 
                            {
                                configPair.storage.writeData(configPair.config);
                                logger.log(LOG_INFO, [&]() -> String256
                                            { String256 buf; buf = F("(ConfigManager::saveConfig) Saving config to storage, config: '"); buf.add(decltype(configPair.config)::TYPE_NAME); buf.add('\''); return buf; });
                            }
                            else
                            {
                                logger.log(LOG_DEBUG, [&]() -> String256
                                            { String256 buf; buf = F("(ConfigManager::saveConfig) No changes, skipping save, config: '"); buf.add(decltype(configPair.config)::TYPE_NAME); buf.add('\''); return buf; }); 
                            }
                        } }(configs)),
                  ...); }, configs);
}

template <typename... Configs, typename... RuntimeConfigs>
template <typename Config, typename Type, typename... Types>
void ConfigManager<ConfigPair<Configs, RuntimeConfigs>...>::saveConfigFields(Type Config::*field, Types Config::*...fields)
{
    static_assert(has_type_in_tuple_with_pair<Config, decltype(configs)>::value, "(ConfigManager::saveConfigFields): Config must be one of the Config types in ConfigManager");
    std::apply([this, field, fields...](auto &...configs)
               { (([this, field, fields...](auto &configPair)
                   {
                        if constexpr (std::is_same_v<decltype(configPair.config), Config>)
                        {
                            Config stored = Config::fromDefault();
                            stored = configPair.storage.getData();
                            stored.*field = configPair.config.*field;
                            ((stored.*fields = configPair.config.*fields), ...);

                            if (!(stored == configPair.storage.getData()))
                            {
                                configPair.storage.writeData(stored);
                                logger.log(LOG_INFO, [&]() -> String256
                                            { String256 buf; buf = F("(ConfigManager::saveConfigFields) Saving fields to storage, config: '"); buf.add(decltype(configPair.config)::TYPE_NAME); buf.add('\''); return buf; });
                            }
                            else
                            {
                                logger.log(LOG_DEBUG, [&]() -> String256
                                            { String256 buf; buf = F("(ConfigManager::saveConfigFields) No changes, skipping save, config: '"); buf.add(decltype(configPair.config)::TYPE_NAME); buf.add('\''); return buf; });
                            }
                        } }(configs)),
                  ...); }, configs);
}

template <typename... Configs, typename... RuntimeConfigs>
template <typename Config>
void ConfigManager<ConfigPair<Configs, RuntimeConfigs>...>::resetConfig()
{
    static_assert(has_type_in_tuple_with_pair<Config, decltype(configs)>::value, "(ConfigManager::resetConfig): Config must be one of the Config types in ConfigManager");
    std::apply([this](auto &...configs)
               { (([this](auto &configPair)
                   {
                           if constexpr (std::is_same_v<decltype(configPair.config), Config>)
                           {
                               configPair.config = decltype(configPair.config)::fromDefault();
                               logger.log(LOG_WARN, [&]() -> String256
                                          { String256 buf; buf = F("(ConfigManager::resetConfig) Resetting config to defaults, config: '"); buf.add(decltype(configPair.config)::TYPE_NAME); buf.add('\''); return buf; });
                           } }(configs)),
                  ...); }, configs);
}