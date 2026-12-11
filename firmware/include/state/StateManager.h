#pragma once
#ifndef STATE_MANAGER_H
#define STATE_MANAGER_H

#include <Arduino.h>
#include <array>
#include <functional>
#include <type_traits>

#include "Logger.h"

template <typename State>
class StateManager
{
    static_assert(std::is_enum<State>::value, "State must be an enum");
    static_assert(static_cast<size_t>(State::COUNT) > 0, "State must declare COUNT as its last value");

public:
    using Handler = std::function<void()>;

    explicit StateManager(Logger &logger);

    void onEnter(State state, Handler handler);
    void onTick(State state, Handler handler);
    void onExit(State state, Handler handler);
    void addTransition(State from, State to, std::function<bool()> condition);

    void start(State initial);
    void tick();
    State getState() const;
    uint32_t getEnteredTime() const;
    uint32_t getTimeInState() const;

private:
    struct StateHandlers
    {
        Handler onEnter;
        Handler onTick;
        Handler onExit;
    };

    struct Transition
    {
        State from;
        State to;
        std::function<bool()> condition;
    };

    Logger &logger;
    State current;
    uint32_t enteredTime;

    std::array<StateHandlers, static_cast<size_t>(State::COUNT)> states;
    std::array<Transition, static_cast<size_t>(State::COUNT) * (static_cast<size_t>(State::COUNT) - 1)> transitions;
    size_t transitionCount;

    void switchTo(State next);
};

#include "StateManager.tpp"
#endif // STATE_MANAGER_H
