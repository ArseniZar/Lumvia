#include "MacAddress.h"

MacAddress::MacAddress(const char *eui48Str) : mac{0}
{
    convertToByte(eui48Str, mac);
}

MacAddress::MacAddress(const byte eui64Bytes[]) : mac{0}
{
    memcpy(mac, eui64Bytes, 3);
    memcpy(mac + 3, eui64Bytes + 5, 3);
}

MacAddress::MacAddress() : mac{0}
{
}

MacAddress::MacAddress(const MacAddress &other) : mac{0}
{
    memcpy(mac, other.mac, 6);
}

MacAddress::MacAddress(MacAddress &&other) noexcept : mac{0}
{
    memcpy(mac, other.mac, 6);
}

bool MacAddress::convertToByte(const char *eui48Str, uint8_t *eui48ytes) const
{
    if (eui48Str == nullptr) return false;

    bool hasSeparators = (eui48Str[2] == ':' || eui48Str[2] == '-');
    size_t stride = hasSeparators ? 3 : 2;

    for (size_t i = 0; i < 6; i++)
    {
        byte highNibble = toNibble(eui48Str[i * stride]);
        byte lowNibble  = toNibble(eui48Str[i * stride + 1]);

        if (highNibble == 255 || lowNibble == 255)
        {
            return false;
        }

        eui48ytes[i] = (highNibble << 4) | lowNibble;
    }
    return true;
}

uint8_t MacAddress::toNibble(const char c) const
{
    if (c >= '0' && c <= '9')
    {
        return c - '0';
    }
    if (c >= 'a' && c <= 'f')
    {
        return c - 'a' + 10;
    }
    if (c >= 'A' && c <= 'F')
    {
        return c - 'A' + 10;
    }
    return 255;
}

bool MacAddress::equals(const char *eui48Str) const
{
    uint8_t mac[6] = {0};
    if (!convertToByte(eui48Str, mac))
    {
        return false;
    }
    return memcmp(mac, this->mac, 6) == 0;
}

bool MacAddress::isBroadcast() const
{
    for (uint8_t b : mac)
    {
        if (b != 0xFF)
        {
            return false;
        }
    }
    return true;
}

String18 MacAddress::getEUI48Str() const
{
    char macStr[18];
    snprintf(macStr, sizeof(macStr), "%02X:%02X:%02X:%02X:%02X:%02X",
             mac[0], mac[1], mac[2], mac[3], mac[4], mac[5]);
    return String18(macStr);
}

const uint8_t *MacAddress::getEUI48Bytes() const
{
    return mac;
}

void MacAddress::getEUI48Bytes(uint8_t *macAddress) const
{
    memcpy(macAddress, mac, 6);
}

void MacAddress::getEUI64Bytes(uint8_t *macAddress) const
{
    memcpy(macAddress, mac, 3);
    macAddress[3] = 0xFF;
    macAddress[4] = 0xFE;
    memcpy(macAddress + 5, mac + 3, 3);
}

void MacAddress::getShortMacBytes(uint8_t *macAddress) const
{
    macAddress[0] = mac[4];
    macAddress[1] = mac[5];
}

uint16_t MacAddress::getShortMacAddress() const
{
    return (static_cast<uint16_t>(mac[4]) << 8) | mac[5];
}

String5 MacAddress::getShortMacStr() const
{
    char macStr[5];
    snprintf(macStr, sizeof(macStr), "%02X%02X", mac[4], mac[5]);
    return String5(macStr);
}

void MacAddress::getShortBroadcastBytes(uint8_t *broadcast) const
{
    broadcast[0] = 0xFF;
    broadcast[1] = 0xFF;
}

String5 MacAddress::getShortBroadcastStr() const
{
    return String5("FFFF");
}

uint16_t MacAddress::getShortBroadcastAddress() const
{
    return 0xFFFF;
}

uint16_t MacAddress::fromLEShortMacBytes(const uint8_t *shortMacBytes)
{
    return (static_cast<uint16_t>(shortMacBytes[1]) << 8) | shortMacBytes[0];
}

void MacAddress::toLEShortMacBytes(uint8_t *outShortMacBytes, uint16_t shortAddress)
{
    outShortMacBytes[0] = static_cast<uint8_t>(shortAddress & 0xFF);
    outShortMacBytes[1] = static_cast<uint8_t>((shortAddress >> 8) & 0xFF);
}

String5 MacAddress::getShortMacStr(uint16_t shortAddress){
    char macStr[5];
    snprintf(macStr, sizeof(macStr), "%04X", shortAddress);
    return String5(macStr);
}

bool MacAddress::operator==(const MacAddress &other) const
{
    return memcmp(mac, other.mac, 6) == 0;
}

bool MacAddress::operator!=(const MacAddress &other) const
{
    return !(*this == other);
}

MacAddress &MacAddress::operator=(const MacAddress &other)
{
    if (this != &other)
    {
        memcpy(mac, other.mac, 6);
    }
    return *this;
}

MacAddress &MacAddress::operator=(MacAddress &&other) noexcept
{
    if (this != &other)
    {
        memcpy(mac, other.mac, 6);
    }
    return *this;
}
