# Hoop Upload

An upload website where every file is a basketball. Add files, pull the ball back, let go, and sink it in the hoop. A file is uploaded only when its ball drops through the net. Missed balls roll back into the rack for another try.

## Run

Needs Node 18 or later. No packages to install.

```bash
npm start
```

Open http://localhost:3000.

To run it online, open https://codesandbox.io/p/devbox/github/nardeen-karam/hoop-upload/tree/codesandbox (the `codesandbox` branch mirrors `main`). CodeSandbox starts the server for you (see `.codesandbox/tasks.json`). The first start takes about a minute, and uploads live only in that sandbox.

Set `PORT` to use another port. The server listens on `127.0.0.1` only; set `HOST=0.0.0.0` if you want other devices on your network to reach it.

## How to play

- **Add files**: press "Add files" or drag files onto the page. Each one joins the rack (top left).
- **Pick the basket position**: the switch in the header puts the basket **on the side** (the court seen from the side) or **in front** of you (seen from behind the shooter, in 3D). The page remembers your choice.
- **Shoot (side)**: press on the ball, pull back like a slingshot and release. The dotted arc shows the start of the throw.
- **Shoot (front)**: press on the ball and pull it down. The further you pull, the harder the throw. Pull a little left or right to aim the other way. Release to shoot.
- **Score**: a basket uploads the file to `uploads/`. It then appears in "In the net" (bottom right), where you can download it.
- **Skip**: Space moves the current ball to the back of the rack.

## Server endpoints

| Method | Path | What it does |
| --- | --- | --- |
| GET | `/` | The game page |
| POST | `/upload?name=<file name>` | Raw file body, stored in `uploads/` (max 100 MB, never overwrites) |
| GET | `/files` | JSON list of uploaded files |
| GET | `/uploads/<name>` | Downloads a file (always as an attachment) |
