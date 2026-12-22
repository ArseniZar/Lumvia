#pragma once
#ifndef BUTTON_H
#define BUTTON_H

#include <Arduino.h>
#include <functional>
#include <uButton.h>

#include "Logger.h"

#ifndef BUTTON_POWER_HOLD_TIME
#define BUTTON_POWER_HOLD_TIME (UB_HOLD_TIME * 2)
#endif

class Button
{
public:
    Button(Logger &logger, uint8_t pin);

    void begin();
    void tick();

    void onPowerOnHold(std::function<void()> callback);
    bool hold();

private:
    Logger &logger;
    uButton button;

    std::function<void()> powerOnHoldCallback;
};

#endif // BUTTON_H
