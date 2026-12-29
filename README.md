<h1 align="center">
  <img src="./docs/media/logo.png" width="32" alt=""> Lumvia
</h1>

<h3 align="center">Control your LED strips from anywhere</h3>

<p align="center">
  <a href="https://arsenizar.github.io/Lumvia/"><img src="./docs/media/button-app.svg" width="300" alt="Open the Lumvia App in the browser"></a>
  &nbsp;
  <a href="https://t.me/lumvia_led_bot"><img src="./docs/media/button-telegram.svg" width="300" alt="Open @lumvia_led_bot in Telegram"></a>
</p>

<p align="center">
  <img src="./docs/media/main-app-devices.webp" width="820" alt="Lumvia on a laptop and a phone">
</p>

## Limitations

**One bot works with one device.** Telegram lets only one reader use a bot token at a time, so every new device needs its own new bot.
The app needs one more bot for itself. All of them meet in a private channel.

<p align="center">
  <img src="./docs/media/guide-bots-overview.webp" width="820" alt="One app bot and one bot per device, all of them admins of one private channel">
</p>

- **One channel is one room.** Devices of the same room share a channel.
- **Only ESP8266 boards and WS2812B strips** are supported now, up to 300 LEDs per device.
- **Only 2.4 GHz Wi-Fi.** The ESP8266 doesn't see 5 GHz networks.

## Connect the app

### 1. Create the bots

Open **[@BotFather](https://t.me/BotFather)** and create a bot twice: for the app and for the device. Save both tokens.

<p align="center">
  <img src="./docs/media/telegram-create-bots.webp" width="300" alt="In BotFather: send /newbot, send a name and a username, copy the token. Then the same for the second bot">
</p>

### 2. Create the channel

Make the channel private and add both bots as admins with these rights. Then copy a link to any message: the app will ask for it.

| Bot | Post Messages | Change Channel Info |
|---|---|---|
| App bot | Yes | Yes, to rename the room from the app |
| Device bot | Yes | No |

<p align="center">
  <img src="./docs/media/telegram-create-channel.webp" width="300" alt="Create a private channel, add the app bot and the device bot as admins, copy a link to a message">
</p>

The Telegram videos are a simplified animation, so the real screens may look a little different.

### 3. Open the app

Open **[@lumvia_led_bot](https://t.me/lumvia_led_bot)** in Telegram or the **[Lumvia App](https://arsenizar.github.io/Lumvia/)** in a browser.
This bot only opens the app: paste the token of **your own app bot**, then the link to the message.

<p align="center">
  <img src="./docs/media/guide-connect-app.webp" width="820" alt="1. Paste the token of the app bot, 2. continue, 3. paste the link to a message in the channel, 4. continue, 5. select the devices, 6. add them">
</p>

The app finds only devices that are already set up. If yours isn't ready yet, [connect it](#connect-a-device) first,
then open the app again and press **Find devices**.

Here is the whole way from the first screen to changing colors:

<p align="center">
  <img src="./docs/media/main-app-demo.webp" width="300" alt="Lumvia: adding a room, finding devices, changing colors">
</p>

## Connect a device

### 1. Install the firmware

Choose the way that fits you.

#### You have a ready Lumvia module

It already has the firmware, so you don't need a cable or any programs. To update it, use the settings page on the device:

1. Download the latest `firmware-vX.Y.Z.bin` from [Releases](https://github.com/ArseniZar/Lumvia/releases).
2. Hold the button on the module for about a second. It turns on its own Wi-Fi network.
3. Join this network from your phone or computer. The settings page opens by itself (captive portal). If it doesn't, go to [http://192.168.4.1](http://192.168.4.1).
4. Choose **Firmware update** and upload the file. The module restarts with the new version.

If you don't need an update, go straight to [the settings](#2-open-the-device-settings).

#### You have a new board: VS Code and PlatformIO

1. Install [VS Code](https://code.visualstudio.com/) and the [PlatformIO IDE](https://marketplace.visualstudio.com/items?itemName=platformio.platformio-ide) extension.
2. Download this repository and open its `firmware` folder in VS Code.
3. In `src/config`, copy `ConfigDefault.cpp.example` to `ConfigDefault.cpp`.
4. Start [Docker](https://docs.docker.com/get-docker/): the build needs it to put the settings page into the firmware.
5. Connect the board over USB. In the PlatformIO panel, choose **release → General → Upload**.

The same from the terminal is described in [Development](#firmware).

#### You have a new board: ready file

Download the file from [Releases](https://github.com/ArseniZar/Lumvia/releases), connect the board over USB and run:

```bash
pip install esptool
esptool --port <PORT> write_flash 0x0 firmware-vX.Y.Z.bin
```

### 2. Open the device settings

A device without Wi-Fi starts its own access point with a **captive portal**: once your phone joins the network,
the settings page opens by itself, like in a hotel or a cafe.

<p align="center">
  <img src="./docs/media/config-app-demo.webp" width="300" alt="configApp: connecting to Wi-Fi, setting up the strip and the bot">
</p>

1. Join the Wi-Fi network **SmartHome**, password **12345678**.
2. If the page doesn't open, go to [http://192.168.4.1](http://192.168.4.1).
3. In **Network**, choose your home Wi-Fi.
4. In **LED strip**, set the device name and the number of LEDs.
5. In **Telegram bot**, paste the token of the **device bot**.
6. Press **Close**. The device leaves setup mode and turns its access point off.

It's a good idea to change the access point password in **Network → Access point**.

### Adding one more device

Create a new bot, add it to the same channel as an admin that can post messages, and paste its token into the new device.

## About

Lumvia lights up addressable LED strips and lets you control them from a phone or a computer, at home or away.
You don't need port forwarding, a Raspberry Pi or a paid cloud: the device and the app meet in a private Telegram channel.

- **Control from anywhere.** Color, brightness, presets and power work wherever you have internet.
- **Several devices at once.** Group devices by room, then control one of them or many together.
- **Setup from the phone.** A new device opens its own Wi-Fi network and a settings page. Nothing has to be written into the code.
- **Your own bots.** Tokens stay in your browser and on your device. There is no Lumvia server in between.

## How it works

The **private Telegram channel is the message broker**. The web app (**mainApp** in this repository) and the device never connect to each other directly:
both only talk to the Telegram Bot API, so home routers and changing IP addresses don't get in the way.
Solid lines show everyday work, dotted lines show the first setup.

```mermaid
flowchart TB
    user(["You"])
    main["<b>mainApp</b><br/>web app or Telegram Mini App"]
    broker{{"<b>Telegram channel</b><br/>message broker<br/>one channel = one room"}}
    config["<b>configApp</b><br/>settings page in the captive portal"]

    subgraph device["Your device"]
        fw["<b>Firmware</b><br/>ESP8266"]
        led["<b>LED strip</b><br/>WS2812B"]
    end

    user -->|"everyday control"| main
    user -.->|"first setup"| config
    main <-->|"app bot, HTTPS"| broker
    broker <-->|"device bot, long polling"| fw
    config <-.->|"HTTP API"| fw
    fw -->|"color data"| led

    classDef person fill:#334155,stroke:#94a3b8,color:#ffffff
    classDef app fill:#6d28d9,stroke:#c4b5fd,color:#ffffff
    classDef tg fill:#0369a1,stroke:#7dd3fc,color:#ffffff,stroke-width:3px
    classDef hw fill:#b45309,stroke:#fcd34d,color:#ffffff
    class user person
    class main,config app
    class broker tg
    class fw,led hw
    style device fill:transparent,stroke:#94a3b8,stroke-dasharray:4 4,color:#94a3b8
    linkStyle default stroke:#94a3b8,stroke-width:2px
```

1. You pick a color in mainApp, and the **app bot** posts a JSON command to the channel.
2. The **device bot** on the ESP8266 reads the channel. The device runs commands sent to its MAC address or to all devices.
3. The strip changes color. When the app asks for the current state, the device answers in the same channel.

Two kinds of bots are needed because a Telegram bot doesn't receive its own messages.

The exact messages and endpoints are described in [docs/protocols](docs/protocols/README.md).

## Hardware

| Part | Supported now |
|---|---|
| Board | **ESP8266** with 4 MB of flash (ESP-12E: NodeMCU, Wemos D1 mini). ESP32 is not supported. |
| LED strip | **WS2812B** and compatible WS2812x strips, 1 to 300 LEDs |
| Strip data line | **GPIO3**, marked RX. The pin is fixed: the strip is driven through DMA. |
| Button | Between **GPIO4** (D2) and GND |

- **Power.** Power long strips from their own supply and connect its GND to the board's GND.
- **Wrong colors.** The firmware sends colors in BRG order. If red, green and blue are mixed up on your strip,
  change `NeoBrgFeature` in [App.h](firmware/include/app/App.h), for example to `NeoGrbFeature`.
- **Button.** Hold it for about 0.6 s while the device works to open the settings.
  Hold it from power-on for about 1.2 s to reset everything to defaults.

## Development

Each part runs on its own. Clone the repository first:

```bash
git clone https://github.com/ArseniZar/Lumvia.git
cd Lumvia
```

| Folder | What it is | Built with |
|---|---|---|
| [mainApp/](mainApp/) | The remote control | React, TypeScript, Vite, Tailwind CSS |
| [configApp/](configApp/) | The settings page stored in the firmware | Preact, TypeScript, Vite, Tailwind CSS |
| [firmware/](firmware/) | The program for the ESP8266 | C++17, PlatformIO, Arduino |
| [docs/](docs/README.md) | Protocols and media | OpenAPI, AsyncAPI |

Both apps need Node.js 26.1.0 and [pnpm](https://pnpm.io/installation).

### mainApp

```bash
cd mainApp
pnpm install
pnpm dev:mock
```

Open `http://localhost:5173/Lumvia/`. This mode has a fake Telegram and ten fake devices, so no bot or board is needed.
Any token of the right shape works, for example `123456789:mock-demo-token-not-a-real-one`, and so does the channel `@mylights`.

- `pnpm dev` works with the real Telegram.
- `pnpm build` creates the production version in `dist/`.

### configApp

```bash
cd configApp
pnpm install
pnpm dev:mock
```

Open `http://localhost:5173`. The device is fake here too; the password `wrongpass` shows a failed connection.

- `pnpm dev` works with a real device at `192.168.4.1`. Your computer must be on the device's Wi-Fi.
- `pnpm build` creates a single `dist/index.html`. The firmware build does this for you.

### Firmware

You need:

- [VS Code](https://code.visualstudio.com/) with the [PlatformIO IDE](https://marketplace.visualstudio.com/items?itemName=platformio.platformio-ide) extension. It builds the firmware and uploads it to the board.
- [Docker](https://docs.docker.com/get-docker/), running. The `release` build uses it to build configApp and put it into the firmware.

Open the `firmware` folder in VS Code, not the whole repository: PlatformIO looks for `platformio.ini` there.

#### 1. Copy the default config

In `src/config`, copy `ConfigDefault.cpp.example` and name the copy `ConfigDefault.cpp`:

```bash
cp src/config/ConfigDefault.cpp.example src/config/ConfigDefault.cpp
```

Don't skip this step. Without the file the firmware still compiles, but it has no default settings and crashes at start.
The file holds the access point name and password, the number of LEDs, the button pin and the timeouts, with a comment for each.
You can keep it as is. Git ignores it, so your passwords and tokens won't be committed.

#### 2. Choose the environment

| | `release` | `developer` |
|---|---|---|
| Use it for | The normal firmware | Writing and debugging code |
| configApp | Built with Docker every time and saved to `include/webserver/index.h` | Not built, the existing `index.h` is used |
| Docker | Needed | Not needed |
| Logs in the serial port | No | Yes |
| Settings on the device | Kept | **Reset to `ConfigDefault.cpp` at every start** |

#### 3. Build and upload

**Always build `release` first.** It creates `index.h`, and without this file `developer` doesn't compile.

In the PlatformIO panel of VS Code:

1. Start Docker and choose **release → General → Build**. Now `index.h` is there.
2. Connect the board over USB.
3. Choose **General → Upload** in the environment you need: `release` or `developer`.
4. For `developer`, open **General → Monitor** to see the logs.

After you change configApp, build `release` again, otherwise `developer` keeps the old page.
Because `developer` resets the settings, put your Wi-Fi and bot token into `ConfigDefault.cpp`.

<details>
<summary>The same from the terminal, without VS Code</summary>

You need Python 3.12. Run this in the `firmware` folder:

```bash
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt

pio run -e release                         # build, creates index.h
pio run -e release -t upload               # upload the normal firmware
pio run -e developer -t upload -t monitor  # or the developer one, with logs
```

</details>
