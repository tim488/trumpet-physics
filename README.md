# How a trumpet works

**[Open the page](https://tim488.github.io/trumpet-physics/)**

An interactive page in German and English that explains the physics of the trumpet:
from the lips through the air column to the sound in the room, and what carries over to
trombone, horn, euphonium and tuba. The curves are
computed in the browser from a physical model.

```sh
npm start   # http://localhost:8080
npm test
```

Needs Python 3 for the local server and Node 22 for the tests. There are no
dependencies and no build step. Any static web host works.

- `index.html` holds all text. German and English stand next to each other.
- `src/physics/` is the model, `src/ui/figures/` has one file per figure.
- [docs/model.md](docs/model.md) describes methods, checks and limits.

## License

[MIT](LICENSE)
