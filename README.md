# Bharul

A Safari- and Edge-adaptive Progressive Web App starter for local camera and media preview.

## Run locally

Camera access requires HTTPS, except on localhost. From this folder run:

```bash
python3 -m http.server 8000
```

Then open `http://localhost:8000` in Safari or Edge.

## Deploy

Upload the contents of this folder to an HTTPS host. Installability and service-worker caching require HTTPS (localhost is allowed for development).

## Implemented

- Official app branding: Bharul.
- Browser and iOS-device detection for Safari/Edge and other browsers.
- Capability checks for secure context, camera API, WebRTC, MediaRecorder, and camera permission state where exposed.
- User-initiated front/rear camera access through `getUserMedia()`.
- Local camera video recording with MediaRecorder, stop controls, and a downloadable recording when supported by the browser.
- A pose and camera checklist assistant that turns a written shot request into practical framing and recording steps.
- Local photo, video, and audio selection and preview.
- Responsive PWA manifest, SVG app icon, and service-worker shell caching.
- Clear limitations and recovery guidance; no simulated calling controls.

## Not implemented yet

- Real one-to-one voice/video calling using the deployed WebSocket signaling service and WebRTC. Calls require both people to keep the page open and grant camera/microphone access. STUN is configured; a TURN relay is recommended for restrictive networks. Incoming/background call notifications have additional browser and iOS restrictions.
- AI image/video analysis or automatic pose editing. The included pose assistant creates a local filming checklist only; real AI analysis/editing requires a separately configured AI provider and secure server-side API key.
- Persistent server media upload, user accounts, encrypted messaging, and group chat. Media remains local to the browser until a separately configured persistent storage provider and access controls are added.
- Replacing another website's camera feed or controlling another tab. Ordinary Safari/Edge pages are isolated by browser security and cannot do this.

## Privacy and compatibility

Camera permission is requested only after the user presses Start camera. Files are previewed locally using object URLs; this starter does not upload them. Browser support varies by iOS version, browser engine, media codec, and hosting configuration. Safari and Edge on iOS share Apple's WebKit engine and do not gain unrestricted native iOS calling APIs.


## AI image editing setup

Bharul can send a user-selected photo or still frame to the OpenAI Images Edits API. The API key is read only by the server; never place it in frontend JavaScript. Deploy the updated `server.js`, `package.json`, `index.html`, `app.js`, and `styles.css` together. The service uses Node.js 20+ and installs `busboy` for bounded multipart uploads.

In Render, open the `bharul-call-server` service, go to **Environment**, and add `OPENAI_API_KEY` with your OpenAI API key. Optionally set `OPENAI_IMAGE_MODEL` (default: `gpt-image-2.5-sunburst`). Save changes and redeploy. API usage is billed separately by the AI provider; Render Free hosting does not include AI API credits.

The `/ai/edit-image` endpoint accepts one JPG, PNG, or WEBP image up to 10 MB and a prompt up to 2,000 characters. It checks the same-origin allowlist, applies a basic per-IP rate limit, and returns the generated image. For video uploads, the browser extracts a single frame and edits that still image; it does not create a new video. This starter has no user login, so add authenticated access and stronger distributed abuse controls before exposing AI editing publicly.


## Private Google Sign-In

The app now has a private Google OAuth sign-in flow. Only the verified Google account `Danwalton00@gmail.com` is allowed. There is no public registration or separate Bharul password. The server checks a signed, HttpOnly, Secure session cookie for the app, protected APIs, and WebSocket call signaling.

Before the new login can work, configure these environment variables on the Render web service:

- `GOOGLE_CLIENT_ID`: OAuth 2.0 Web application client ID from Google Cloud.
- `GOOGLE_CLIENT_SECRET`: matching OAuth client secret. Keep this only in Render, never in GitHub or browser code.
- `GOOGLE_REDIRECT_URI`: exact HTTPS callback URL, for example `https://bharul-call-server.onrender.com/auth/callback` (use the actual deployed hostname).
- `SESSION_SECRET`: a random secret of at least 32 characters.

In Google Cloud Console, configure the OAuth consent screen and create an OAuth client with application type **Web application**. Add the deployed Bharul origin under **Authorized JavaScript origins** (for example `https://bharul-call-server.onrender.com`) and the exact callback URL above under **Authorized redirect URIs**. Add the exact same callback URL to Render as `GOOGLE_REDIRECT_URI`.

Generate a session secret locally with `openssl rand -base64 48`; paste the output directly into Render's secret environment variable field. Do not send credentials or secrets in ChatGPT. Save the Render environment changes and deploy the branch after reviewing/merging it. The health endpoint remains public for Render health checks; the website, APIs, media endpoints, and call signaling require the authorized session.


## ElevenLabs voice conversion for calls

Bharul can route call microphone audio through the ElevenLabs Voice Changer API before sending it to the other WebRTC participant. Set `ELEVENLABS_API_KEY` in the Render service Environment settings. The selected voice defaults to `T720RsqorTx4ZZWohrNN`; optionally set `ELEVENLABS_VOICE_ID` to a saved ElevenLabs voice ID. Never put the API key in browser JavaScript or commit it to GitHub.

The call uses short microphone recording chunks (about 1.8 seconds) and the ElevenLabs `/v1/voice-changer/{voice_id}` endpoint. This is chunked conversion, not continuous low-latency streaming; expect pauses or delay depending on network and provider response time. The outgoing Web Audio path applies gain and a dynamics compressor to increase perceived loudness while reducing clipping. If the conversion service is unavailable, converted audio is not silently replaced with the raw microphone.
