# Fullscreen Tiles Home Page

This is a local tile launcher page for Linux GUI startup.

## 1) Test locally

From this folder, start a local web server:

```bash
python3 -m http.server 8787
```

Open:

```bash
http://127.0.0.1:8787/
```

## 2) Edit your tiles

Update `links.json`.

- Category tile:

```json
{
  "title": "Category name",
  "description": "Optional subtitle",
  "items": [
    { "title": "Sub item", "url": "https://example.com" }
  ]
}
```

- Link tile:

```json
{
  "title": "ChatGPT",
  "description": "Optional subtitle",
  "url": "https://chat.openai.com/"
}
```

## 3) Autostart in fullscreen on Debian (XFCE/LXDE/GNOME)

Create launcher script at `~/start-tiles.sh`:

```bash
#!/usr/bin/env bash
cd "$HOME/tiles"
python3 -m http.server 8787 >/tmp/tiles-http.log 2>&1 &
sleep 2
chromium --kiosk --app=http://127.0.0.1:8787/
```

Then:

```bash
chmod +x ~/start-tiles.sh
```

Create autostart entry at `~/.config/autostart/tiles.desktop`:

```ini
[Desktop Entry]
Type=Application
Name=Tiles Home
Exec=/home/kunz/start-tiles.sh
X-GNOME-Autostart-enabled=true
```

Replace `/home/kunz` with your actual username path.

## 4) Optional: hide mouse and disable screensaver (kiosk polish)

You can add desktop-environment-specific kiosk tweaks later if needed.
