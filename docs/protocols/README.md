# Protocols

How Lumvia components talk to each other. A folder is named `<client>-<server>`:
the first part starts the exchange, the second one answers.

| Protocol | Who → whom | Transport | Spec |
|---|---|---|---|
| Device setup | configApp → firmware | HTTP (captive portal / local network) | [configapp-firmware/openapi.yaml](configapp-firmware/openapi.yaml) |
| Device control | mainApp ⇄ firmware | Telegram chat | [mainapp-firmware/asyncapi.yaml](mainapp-firmware/asyncapi.yaml) |

- `openapi.yaml`: synchronous request/response ([OpenAPI](https://spec.openapis.org/oas/v3.0.0)).
- `asyncapi.yaml`: asynchronous messages ([AsyncAPI](https://www.asyncapi.com/docs/reference/specification/v3.0.0)).
