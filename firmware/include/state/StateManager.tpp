#pragma once
#include "StateManager.h"

template <typename State>
StateManager<State>::StateManager(Logger &logger)
    : logger(logger),
      current(State::COUNT),
      enteredTime(0),
      states(),
      transitions(),
      transitionCount(0)
{
}

template <typename State>
void StateManager<State>::onEnter(State state, Handler handler)
{
    if (state >= State::COUNT)
    {
        logger.log(LOG_ERROR, F("(StateManager::onEnter) Invalid state"));
        return;
    }

    states[static_cast<size_t>(state)].onEnter = std::move(handler);
}

template <typename State>
void StateManager<State>::onTick(State state, Handler handler)
{
    if (state >= State::COUNT)
    {
        logger.log(LOG_ERROR, F("(StateManager::onTick) Invalid state"));
        return;
    }

    states[static_cast<size_t>(state)].onTick = std::move(handler);
}

template <typename State>
void StateManager<State>::onExit(State state, Handler handler)
{
    if (state >= State::COUNT)
    {
        logger.log(LOG_ERROR, F("(StateManager::onExit) Invalid state"));
        return;
    }

    states[static_cast<size_t>(state)].onExit = std::move(handler);
}

template <typename State>
void StateManager<State>::addTransition(State from, State to, std::function<bool()> condition)
{
    if (from >= State::COUNT || to >= State::COUNT)
    {
        logger.log(LOG_ERROR, F("(StateManager::addTransition) Invalid state"));
        return;
    }

    if (from == to)
    {
        logger.log(LOG_ERROR, F("(StateManager::addTransition) Transition to the same state"));
        return;
    }

    if (!condition)
    {
        logger.log(LOG_ERROR, F("(StateManager::addTransition) Empty condition"));
        return;
    }

    // A pair can be registered only once, so the array can never overflow
    for (size_t i = 0; i < transitionCount; ++i)
    {
        if (transitions[i].from == from && transitions[i].to == to)
        {
            logger.log(LOG_ERROR, F("(StateManager::addTransition) Transition already registered"));
            return;
        }
    }

    transitions[transitionCount++] = Transition{from, to, std::move(condition)};
}

template <typename State>
void StateManager<State>::start(State initial)
{
    if (initial >= State::COUNT)
    {
        logger.log(LOG_ERROR, F("(StateManager::start) Invalid state"));
        return;
    }

    if (current != State::COUNT)
    {
        logger.log(LOG_WARN, F("(StateManager::start) Already started"));
        return;
    }

    current = initial;
    enteredTime = millis();

    logger.log(LOG_INFO, [&]() -> String64
               { String64 buf; buf.add(F("(StateManager::start) Started, state: ")); buf.add(static_cast<unsigned int>(current)); return buf; });

    const auto &enter = states[static_cast<size_t>(current)].onEnter;
    if (enter)
        enter();
}

template <typename State>
void StateManager<State>::tick()
{
    if (current == State::COUNT)
        return;

    // Transitions are checked in registration order, the first one that fires wins
    for (size_t i = 0; i < transitionCount; ++i)
    {
        const Transition &transition = transitions[i];
        if (transition.from == current && transition.condition())
        {
            switchTo(transition.to);
            return;
        }
    }

    const auto &tick = states[static_cast<size_t>(current)].onTick;
    if (tick)
        tick();
}

template <typename State>
State StateManager<State>::getState() const
{
    return current;
}

template <typename State>
uint32_t StateManager<State>::getEnteredTime() const
{
    return enteredTime;
}

template <typename State>
uint32_t StateManager<State>::getTimeInState() const
{
    return millis() - enteredTime;
}

template <typename State>
void StateManager<State>::switchTo(State next)
{
    logger.log(LOG_INFO, [&]() -> String64
               { String64 buf; buf.add(F("(StateManager::switchTo) State changed: ")); buf.add(static_cast<unsigned int>(current)); buf.add(F(" -> ")); buf.add(static_cast<unsigned int>(next)); return buf; });

    const auto &exit = states[static_cast<size_t>(current)].onExit;
    if (exit)
        exit();

    current = next;
    enteredTime = millis();

    const auto &enter = states[static_cast<size_t>(current)].onEnter;
    if (enter)
        enter();
}
