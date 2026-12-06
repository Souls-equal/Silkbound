# Hollowreach / Silkbound

[Français](README.md) | English

A Bloxd.io game repository containing the existing World Code, readable sources, code blocks, assets and design documents. This is not a Node application to run: the game scripts are intended to be pasted into a Bloxd world.

## Repository layout

| Directory | Contents |
| --- | --- |
| [`world-code/`](world-code/) | World Code scripts and separate prototypes. |
| [`src/`](src/) | Annotated sources and an experimental room library. |
| [`code-blocks/`](code-blocks/) | Chapter I room blocks and forge test blocks. |
| [`data/`](data/) | Crates v1 configuration and reward tables. |
| [`assets/`](assets/) | MeshForge models, texture pack and original archives. |
| [`previews/`](previews/) | HTML mockups, CSS, images and data used for previews. |
| [`docs/`](docs/) | Design documents, audits and historical notes. |
| [`tools/`](tools/) | Historical tools; see their status below. |
| [`tests/`](tests/) | Local repository structure and syntax checks. |

## Starting points and cautions

- **Owner-confirmed development baseline:** [`HOLLOWREACH_CAMPAIGN_27_WORLD_CODE.js`](world-code/HOLLOWREACH_CAMPAIGN_27_WORLD_CODE.js). It is byte-for-byte identical to the code supplied by the user. According to the owner, later versions, including build 51, did not work: they are kept only as historical references and must not replace build 27 as the baseline. The exact causes have not been established here; selecting this baseline is not an in-game test.
- Lobby, forge and crate scripts are separate, often standalone experiments. **Do not paste them one after another assuming they will combine:** their callbacks and state may overwrite one another. Check integration and experiment in a disposable world.
- [`assets/texture-pack/HOLLOWREACH_FINAL_TEXTURE_PACK/`](assets/texture-pack/HOLLOWREACH_FINAL_TEXTURE_PACK/) preserves the pack's internal structure. Archives are kept for reference; the local checks do not require them.
- Existing documents are historical: their paths, commands, build names and test results may refer to missing files or to versions from before the reorganization. In particular, `docs/BUILD.md` describes tools and test suites **not present in this repository**; it cannot currently be used to rebuild or certify the builds. `tools/patch_campaign35.py` also requires a missing build 28. Do not assume those old commands have been validated.
- `src/rooms/` and `code-blocks/chapter-1/` describe an experimental architecture, not a proven integration into campaign 27. The `modules` and `launchers` files have different roles.

## Local checks

With Python 3 and Node.js installed, run:

```sh
python3 tests/check_repo.py
```

This checks room manifest paths, standalone JavaScript syntax and repository JSON. It does not test gameplay, network interactions or the Bloxd APIs. `world-code/world_code.template.js` contains generation markers and is deliberately not standalone JavaScript. The historical generators and their dependencies do not currently form a reproducible build pipeline.

## Proposed next steps

The [proposals for the project owner](docs/PROPOSALS_OWNER_EN.md) describe the seven points awaiting approval before implementation. Pull request rules are in [ARENARULES.md](ARENARULES.md). Official documentation: [Bloxd.io](https://bloxd.io/docs).
