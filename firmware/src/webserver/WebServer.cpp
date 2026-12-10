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
      lastUserRequestTime(0),
      lastSystemRequestTime(0),
      lastCaptiveRequestTime(0),
      captivePortal(false),
      redirectUri(F("")),
      handlers()
{
    MDNS.addService(F("http"), F("tcp"), port);
}

void WebServer::begin()
{
    handlers[{"/", HTTPMethod::GET}] = [this](ghttp::ServerBase::Request &request)
    {
        this->handleRoot();
    };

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
            ghttp::ServerBase::Headers headers(200);
            headers.add(F("Access-Control-Allow-Headers"), F("Content-Type"));
            server.beginResponse(headers);
            server.send(204);
            return;
        }

        auto it = handlers.find({request.path().c_str(), parseMethod(request.method())});

        if (it != handlers.end()) {
            const auto type = it->first.getType();
            
            if (type == EndpointType::User) {
                this->lastUserRequestTime = millis();
            } else if (type == EndpointType::System) {
                this->lastSystemRequestTime = millis();
            }

            it->second(request);
        } 
        else 
        {   
            this->lastCaptiveRequestTime = millis();
            this->handleNotFound(request);
        } });
}

void WebServer::start()
{
    logger.log(LOG_INFO, F("(WebServer::start) Starting Web Server..."));
    server.begin();
    serverRunning = true;
    lastUserRequestTime = millis();

    logger.log(LOG_INFO, F("(WebServer::start) Web Server started successfully"));
}

void WebServer::handleRoot()
{
    logger.log(LOG_DEBUG, F("(WebServer::handleRoot) Handling root page request"));
    server.sendFile_P(index_html, "text/html", true); 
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

        logger.log(LOG_WARN, [&]() -> String128
                   {String128 buf; buf.add(F("(WebServer::handleNotFound) Captive redirect, path: '")); buf.add(path.c_str()); buf.add('\''); return buf; });

        ghttp::ServerBase::Headers headers(302);
        headers.add(F("Location"), Text(redirectUri));
        headers.add(F("Connection"), F("close"));
        headers.add(F("Cache-Control"), F("public, max-age=60")); //TODO проверить, нужно ли кешировать редирект
        server.beginResponse(headers);
        server.send(302);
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

void WebServer::startCaptivePortal(const char *apIpAddress)
{
    logger.log(LOG_DEBUG, F("(WebServer::startCaptivePortal) Starting Captive Portal..."));

    captivePortal = true;
    redirectUri.clear();
    redirectUri.add(F("http://"));
    redirectUri.add(apIpAddress);
    redirectUri.add(F("/"));

    logger.log(LOG_INFO, [&]() -> String128
               { String128 buf; buf = F("(WebServer::startCaptivePortal) Captive Portal started successfully, redirectUri: '"); buf.add(redirectUri); buf.add('\''); return buf; });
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

uint32_t WebServer::getLastUserRequestTime() const
{
    return lastUserRequestTime;
}

uint32_t WebServer::getLastSystemRequestTime() const
{
    return lastSystemRequestTime;
}

uint32_t WebServer::getLastCaptiveRequestTime() const
{
    return lastCaptiveRequestTime;
}