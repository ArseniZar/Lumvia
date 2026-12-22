#include "WebServer.h"

WebServer &WebServer::init(Logger &logger, int port)
{
    static WebServer instance(logger, port);
    return instance;
}

WebServer::WebServer(Logger &logger, int port)
    : logger(logger),
      server(port),
      serverRunning(false),
      lastHeartbeatTime(0),
      lastFinishTime(0),
      configMode(false),
      captivePortal(false),
      handlers()
{
    // TEMP: mDNS disabled while investigating the WDT reset after CONFIG -> WORK
    // MDNS.addService(F("http"), F("tcp"), port);
}

void WebServer::begin()
{
    handlers[{"/", HTTPMethod::GET}] = {EndpointType::Config, [this](ghttp::ServerBase::Request &request)
    {
        this->handleRoot();
    }};

    handlers[{"/api/v1/session/heartbeat", HTTPMethod::POST}] = {EndpointType::Config, [this](ghttp::ServerBase::Request &request)
    {
        this->handleHeartbeat();
    }};

    handlers[{"/api/v1/session/finish", HTTPMethod::POST}] = {EndpointType::Config, [this](ghttp::ServerBase::Request &request)
    {
        this->handleFinish();
    }};
 
    server.useCors(true);

    server.onRequest([this](ghttp::ServerBase::Request request)
                     {  
        logger.log(LOG_INFO, [&]() -> String128 { 
            String128 buf; 
            buf.add(F("(WebServer::onRequest) HTTP request, method: '")); 
            buf.add(request.method().c_str()); 
            buf.add(F("', path: '"));
            buf.add(request.path().c_str());
            buf.add('\''); 
            return buf; 
        });

        if (parseMethod(request.method()) == HTTPMethod::OPTIONS) {
            ghttp::ServerBase::Headers headers(204);
            headers.add(F("Access-Control-Allow-Headers"), F("Content-Type"));
            server.beginResponse(headers);
            server.send(Text(""));
            return;
        }

        auto it = handlers.find({request.path().c_str(), parseMethod(request.method())});
        bool allowed = false;

        if (it != handlers.end()) {
            switch (it->second.type) {
            case EndpointType::Config:
                allowed = configMode;
                break;
            case EndpointType::Work:
                allowed = !configMode;
                break;
            }
        }

        if (allowed) {
            it->second.handler(request);
        }
        else
        {
            this->handleNotFound(request);
        } });
}

void WebServer::start()
{
    logger.log(LOG_INFO, F("(WebServer::start) Starting Web Server..."));
    server.begin();
    serverRunning = true;

    logger.log(LOG_INFO, F("(WebServer::start) Web Server started successfully"));
}

void WebServer::handleRoot()
{
    logger.log(LOG_DEBUG, F("(WebServer::handleRoot) Handling root page request"));
    server.sendFile_P(index_html, index_html_len, "text/html", true, true);
}

void WebServer::handleHeartbeat()
{
    lastHeartbeatTime = millis();
    server.send(204);
}

void WebServer::handleFinish()
{
    logger.log(LOG_INFO, F("(WebServer::handleFinish) Config session finished by user"));
    lastFinishTime = millis();
    server.send(204);
}

void WebServer::handleNotFound(const ghttp::ServerBase::Request &request)
{
    if (captivePortal)
    {
        Text path = request.path();

        if (path.endsWith(F(".ico")) || path.endsWith(F(".png")) || path.endsWith(F(".map")) || path.endsWith(F(".dat")) || path.endsWith(F(".da")))
        {
            logger.log(LOG_WARN, [&]() -> String128
                       {String128 buf; buf.add(F("(WebServer::handleNotFound) Resource not found, path: '")); buf.add(request.path().c_str()); buf.add(F("', method: '")); buf.add(request.method().c_str()); buf.add('\''); return buf; });

            const auto responce = api::ErrorResponse(404, F("Resource not found"));
            const gson::Str payload = api::webserver::serializeResponse(responce);
            logger.log(LOG_DEBUG, [&]() -> String128
                       {String128 buf; buf.add(F("(WebServer::handleNotFound) Response sent, payload: '")); buf.add(Text(payload).c_str()); buf.add('\''); return buf; });
            server.sendSingle(payload, responce.getCode(), F("application/json"));
            return;
        }

        WiFiClient *client = static_cast<WiFiClient *>(server.client());
        const IPAddress localIp = client->localIP();
        char location[32];
        snprintf_P(location, sizeof(location), PSTR("http://%u.%u.%u.%u:%u/"), localIp[0], localIp[1], localIp[2], localIp[3], client->localPort());

        logger.log(LOG_WARN, [&]() -> String128
                   {String128 buf; buf.add(F("(WebServer::handleNotFound) Captive redirect, path: '")); buf.add(path.c_str()); buf.add(F("', location: '")); buf.add(location); buf.add('\''); return buf; });

        ghttp::ServerBase::Headers headers(302);
        headers.add(F("Location"), Text(location));
        headers.add(F("Connection"), F("close"));
        server.beginResponse(headers);
        server.send(Text(""));
        return;
    }

    logger.log(LOG_WARN, [&]() -> String128
               {String128 buf; buf.add(F("(WebServer::handleNotFound) Resource not found, path: '")); buf.add(request.path().c_str()); buf.add(F("', method: '")); buf.add(request.method().c_str()); buf.add('\''); return buf; });

    const auto responce = api::ErrorResponse(404, F("Resource not found"));
    const gson::Str payload = api::webserver::serializeResponse(responce);
    logger.log(LOG_DEBUG, [&]() -> String128
               {String128 buf; buf.add(F("(WebServer::handleNotFound) Response sent, payload: '")); buf.add(Text(payload).c_str()); buf.add('\''); return buf; });
    server.sendSingle(payload, responce.getCode(), F("application/json"));
}

void WebServer::tick()
{
    server.tick();
}

void WebServer::stop()
{
    server.server.stop();
    serverRunning = false;
    logger.log(LOG_INFO, F("(WebServer::stop) Web Server stopped"));
}

bool WebServer::isRunning() const
{
    return serverRunning;
}

void WebServer::startConfigMode()
{
    logger.log(LOG_DEBUG, F("(WebServer::startConfigMode) Starting Config Mode..."));

    configMode = true;

    logger.log(LOG_INFO, F("(WebServer::startConfigMode) Config Mode started successfully"));
}

void WebServer::stopConfigMode()
{
    logger.log(LOG_DEBUG, F("(WebServer::stopConfigMode) Stopping Config Mode..."));

    configMode = false;

    logger.log(LOG_INFO, F("(WebServer::stopConfigMode) Config Mode stopped successfully"));
}

bool WebServer::isConfigModeRunning() const
{
    return configMode;
}

void WebServer::startCaptivePortal()
{
    logger.log(LOG_DEBUG, F("(WebServer::startCaptivePortal) Starting Captive Portal..."));

    captivePortal = true;

    logger.log(LOG_INFO, F("(WebServer::startCaptivePortal) Captive Portal started successfully"));
}

void WebServer::stopCaptivePortal()
{
    logger.log(LOG_DEBUG, F("(WebServer::stopCaptivePortal) Stopping Captive Portal..."));

    captivePortal = false;

    logger.log(LOG_INFO, F("(WebServer::stopCaptivePortal) Captive Portal stopped successfully"));
}

bool WebServer::isCaptivePortalRunning() const
{
    return captivePortal;
}

void WebServer::applyConfig(const WebServerConfig &config)
{
    logger.log(LOG_DEBUG, F("(WebServer::applyConfig) Unchanged: all"));
}

uint32_t WebServer::getLastHeartbeatTime() const
{
    return lastHeartbeatTime;
}

uint32_t WebServer::getLastFinishTime() const
{
    return lastFinishTime;
}
