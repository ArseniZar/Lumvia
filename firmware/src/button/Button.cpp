#include "Button.h"

Button::Button(Logger &logger, uint8_t pin)
    : logger(logger),
      button(pin, INPUT_PULLUP),
      powerOnHoldCallback(nullptr)
{
}

void Button::begin()
{
    if (!powerOnHoldCallback)
        return;

    if (button.readButton())
        logger.log(LOG_INFO, F("(Button::begin) Button is pressed at power-on, waiting for the hold"));

    while (button.readButton())
    {
        button.tick();

        if (button.pressFor(BUTTON_POWER_HOLD_TIME))
        {
            powerOnHoldCallback();
            break;
        }

        yield();
    }
}

void Button::tick()
{
    button.tick();
}

void Button::onPowerOnHold(std::function<void()> callback)
{
    powerOnHoldCallback = std::move(callback);
}

bool Button::hold()
{
    return button.hold();
}
