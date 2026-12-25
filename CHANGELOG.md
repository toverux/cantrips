# Changelog

## [7.0.0](https://github.com/toverux/cantrips/compare/v6.3.0...v7.0.0) (2026-12-25)


### ⚠ BREAKING CHANGES

* **review:** `/ca-review` edits files by default, and its `--loop` and `--fix` flags are gone. Type `/ca-review` for `--loop` or `--fix`, `/ca-review --auto` for `--fsd`, which is still read as its old name for now, and ask in words for no edits to get a report alone. A review started before the update starts over.

### Features

* **compound:** cite code by name, not line, so solution docs outlive edits (CE v3.42.0 sync) ([1fc8c3b](https://github.com/toverux/cantrips/commit/1fc8c3ba9fe65e93ddf192190601aeaea46cb9a0))
* **grilling:** settle small decisions and list them, so the questions left are worth answering ([09d5025](https://github.com/toverux/cantrips/commit/09d50259b2c2ffc4f40cad6427e3c799e1d5eeeb)), refs [#64](https://github.com/toverux/cantrips/issues/64) [#118](https://github.com/toverux/cantrips/issues/118)
* **review:** fix until green by default, with `--auto` to hand it off, so no mode needs recalling ([a35d6f6](https://github.com/toverux/cantrips/commit/a35d6f6486b7c9cd96e7df54c6cc638fb8beb0a7)), refs [#116](https://github.com/toverux/cantrips/issues/116) [#68](https://github.com/toverux/cantrips/issues/68)
* **review:** have the arbiter rule with the verdicts in hand, so no ruling needs a second one ([bb6a31d](https://github.com/toverux/cantrips/commit/bb6a31d96efaecdaeffdb0ce54f27c8527ba002b)), refs [#52](https://github.com/toverux/cantrips/issues/52) [#53](https://github.com/toverux/cantrips/issues/53) [#86](https://github.com/toverux/cantrips/issues/86) [#87](https://github.com/toverux/cantrips/issues/87) [#102](https://github.com/toverux/cantrips/issues/102) [#111](https://github.com/toverux/cantrips/issues/111)
* **skills:** keep work whole unless a split pays off, so small work skips the spec and the tickets ([807961b](https://github.com/toverux/cantrips/commit/807961b06875f16fd5f349ab867f077a6e8c86a3)), refs [#126](https://github.com/toverux/cantrips/issues/126) [#135](https://github.com/toverux/cantrips/issues/135) [#146](https://github.com/toverux/cantrips/issues/146) [#149](https://github.com/toverux/cantrips/issues/149)


### Bug Fixes

* **review:** keep the gate's snapshots beside its state where `.git` is read-only, as on Codex ([3c44f15](https://github.com/toverux/cantrips/commit/3c44f150e64bcc477cb2ff1dc3cfe7f32705ce08)), refs [#62](https://github.com/toverux/cantrips/issues/62)

## [6.3.0](https://github.com/toverux/cantrips/compare/v6.2.0...v6.3.0) (2026-12-23)


### Features

* **mod:** keep the agents out of a session until a skill needs them, saving about 1,300 tokens ([38015a6](https://github.com/toverux/cantrips/commit/38015a6db9b0a35c9e881c78644885cff55cdf9e)), refs [#134](https://github.com/toverux/cantrips/issues/134)


### Bug Fixes

* **review:** suggest `/ca-review` with a level alone, since it takes no path ([26b924f](https://github.com/toverux/cantrips/commit/26b924f30b5a9bc56a0ef5543345d50516e3db10))

## [6.2.0](https://github.com/toverux/cantrips/compare/v6.1.0...v6.2.0) (2026-12-23)


### Features

* **commit:** offer to close a finished feature, so none stays open until someone notices ([83fff00](https://github.com/toverux/cantrips/commit/83fff00068dd0e0d196e03067c0e3ac16c55cfbf)), refs [#133](https://github.com/toverux/cantrips/issues/133) [#70](https://github.com/toverux/cantrips/issues/70)
* **deputy:** end a deputy's grilling on a recap, so you can see and change what it decided ([9a793a4](https://github.com/toverux/cantrips/commit/9a793a4353a05451716e89d67e90d7343f3131cc)), refs [#137](https://github.com/toverux/cantrips/issues/137) [#138](https://github.com/toverux/cantrips/issues/138)


### Bug Fixes

* **review:** stop suggesting a mode flag for `/ca-review`, since agents picked one at random ([e06a35d](https://github.com/toverux/cantrips/commit/e06a35d24c52d4977b74a21e7ced8d4126f20603))
* **roadmap:** print the help after any command, so `add --help` files no item ([460715a](https://github.com/toverux/cantrips/commit/460715ab600580edc7527fa066fde18ed84c0858)), refs [#140](https://github.com/toverux/cantrips/issues/140)

## [6.1.0](https://github.com/toverux/cantrips/compare/v6.0.0...v6.1.0) (2026-12-07)


### Features

* **deputy:** keep the deputy through a compaction, and hand it past questions only on --retroactive ([b9bb2c5](https://github.com/toverux/cantrips/commit/b9bb2c513d1920f7ae95a82609a70997ecc97ef0)), closes [#72](https://github.com/toverux/cantrips/issues/72) [#73](https://github.com/toverux/cantrips/issues/73)

## [6.0.0](https://github.com/toverux/cantrips/compare/v5.1.1...v6.0.0) (2026-12-01)


### ⚠ BREAKING CHANGES

* every skill is renamed with a `ca-` prefix and the old names are gone; `/review-gate` is now `/ca-review` and `/setup-cantrips-loop` is now `/ca-setup-loop`.

### Features

* name every skill `ca-…`, so its command never runs a built-in or another plugin's skill ([4954a6b](https://github.com/toverux/cantrips/commit/4954a6b864e6ed0efd2b107ede9d06a7d5220799)), closes [#76](https://github.com/toverux/cantrips/issues/76) [#117](https://github.com/toverux/cantrips/issues/117)

## [5.1.1](https://github.com/toverux/cantrips/compare/v5.1.0...v5.1.1) (2026-11-30)


### Bug Fixes

* **agents:** keep the agent listing out of dispatched roles, so each review agent costs less ([9e3909e](https://github.com/toverux/cantrips/commit/9e3909ebe03d394a997fd8f7b0b440d12ddd1ff0)), closes [#79](https://github.com/toverux/cantrips/issues/79)
* **commit:** commit with the message on stdin, saving a file write on every commit ([7f7d81b](https://github.com/toverux/cantrips/commit/7f7d81bd2f8654ee2e8628f2fe683b74e6d58635))
* **release:** write release notes on gpt-6.1-terra and keep the full commit list below them ([18c4423](https://github.com/toverux/cantrips/commit/18c44231a45a6684cb8b0952ecf46df1f5cbbe84))
* **review-gate:** ask before a fix changes what users see, so a review keeps an approved look ([479aa2d](https://github.com/toverux/cantrips/commit/479aa2d59c3d9ed7ab4ec5ad54ef30208b48cfcf)), closes [#121](https://github.com/toverux/cantrips/issues/121)
* **review-gate:** keep a run's state where a reboot leaves it, so a crash no longer loses the run ([82507d8](https://github.com/toverux/cantrips/commit/82507d8c45e3e0849e3846692fc55ce25e83a9ca)), closes [#78](https://github.com/toverux/cantrips/issues/78)

## [5.1.0](https://github.com/toverux/cantrips/compare/v5.0.1...v5.1.0) (2026-11-22)


### Features

* **implement:** annotate a ticket with what resuming it needs, through an annotate-ticket verb ([0e90b4c](https://github.com/toverux/cantrips/commit/0e90b4cc7b8cd5b7ce7e885ed2379e043cb109f4)), closes [#106](https://github.com/toverux/cantrips/issues/106)
* **review-gate:** say how the finders' candidates became the verifiers' as those launch ([8ba38c1](https://github.com/toverux/cantrips/commit/8ba38c18af34b4c96f6f6aff892faf7ae1d36c24)), closes [#119](https://github.com/toverux/cantrips/issues/119) [#55](https://github.com/toverux/cantrips/issues/55)


### Bug Fixes

* **mod:** report a new feature to the loop panel once its spec exists, instead of being refused ([77ee515](https://github.com/toverux/cantrips/commit/77ee51549a740a0c51ea10d6b6b364004db2f41a)), closes [#96](https://github.com/toverux/cantrips/issues/96)
* **review-gate:** stop narrating each returning agent, and leave the /compound scan to /commit ([7e5f495](https://github.com/toverux/cantrips/commit/7e5f495de5930d9c287aba1417ec3f4cfa672f51)), closes [#69](https://github.com/toverux/cantrips/issues/69) [#108](https://github.com/toverux/cantrips/issues/108) [#110](https://github.com/toverux/cantrips/issues/110)
* **simplify:** check prose cuts against the text the pass started from, not HEAD ([36147c2](https://github.com/toverux/cantrips/commit/36147c2ba780cf14080a2c5707a2e704bdf9c039)), closes [#85](https://github.com/toverux/cantrips/issues/85)
* **spec:** reread the draft until a pass finds nothing of substance, instead of three times at most ([ab47fea](https://github.com/toverux/cantrips/commit/ab47fea8dc9260a7cc0ebf6ca15117a79e394296)), closes [#113](https://github.com/toverux/cantrips/issues/113)
* **tickets:** put the breakdown to the user in one fixed, scannable format ([01a8738](https://github.com/toverux/cantrips/commit/01a87387a576a53d5eb475560439d3d56c10dec0)), closes [#89](https://github.com/toverux/cantrips/issues/89)

## [5.0.1](https://github.com/toverux/cantrips/compare/v5.0.0...v5.0.1) (2026-11-21)


### Bug Fixes

* **review-gate:** give the arbiter the spec's annotation rule and both numberings of past findings ([a55cd4b](https://github.com/toverux/cantrips/commit/a55cd4bd60d1b8940f60930e541a312cf110e1bd))
* **review-gate:** lead with a tripped stop, and keep a summarized run able to tag what it re-finds ([20752c4](https://github.com/toverux/cantrips/commit/20752c413fc9fb11212fcefbbd323fa7401ad5e2))
* **review-gate:** name an unread stdin, and spell out the fields and merges report accepts ([22c2c18](https://github.com/toverux/cantrips/commit/22c2c18a3da00dcf1fe5e7b50b3b4584c5f7c51a))
* **storage:** stop a refused blocker from wedging later syncs, and hand a failed sync to the agent ([393700c](https://github.com/toverux/cantrips/commit/393700cf9e537b7ca003a876c56d4455cdc17bb0))
* **tickets:** keep a ticket's "Blocked by" line to its blockers, with gated tickets after **Blocks:** ([eddaf56](https://github.com/toverux/cantrips/commit/eddaf56ef2d32e611b70b73554a4a4dae635ccf2))

## [5.0.0](https://github.com/toverux/cantrips/compare/v4.0.0...v5.0.0) (2026-11-17)


### ⚠ BREAKING CHANGES

* **compound:** /compound-refresh is removed; run /compound refresh instead.

### Features

* **compound:** fold /compound-refresh into /compound's refresh job and sync to CE v3.38.1 ([1419632](https://github.com/toverux/cantrips/commit/1419632be5dd268eee17da1c95ca5c47d3a956ff))
* **roadmap:** close a mirrored feature's GitHub issues when it ends, from the commit or on cleanup ([847fba1](https://github.com/toverux/cantrips/commit/847fba17ce952a419da2e8d362cd0615cd77095f))
* **roadmap:** close delivered roadmap items from the commit, and mark a spec's items in flight ([d188758](https://github.com/toverux/cantrips/commit/d188758d3dcf8651f30403b251112d80cbabde1f))
* **roadmap:** drain the roadmap inbox at /compound or a bare /roadmap, recording hits without asking ([11f727a](https://github.com/toverux/cantrips/commit/11f727a322a7fa9610a2bc023dfe97b4265aca95))
* **roadmap:** file an idea on the roadmap at once with `/roadmap <an idea>` ([c07f533](https://github.com/toverux/cantrips/commit/c07f53375405021617d8f8c539a56a1a667bf127))
* **roadmap:** keep a mirrored feature's GitHub issues in step with its folder as the work goes on ([eb17839](https://github.com/toverux/cantrips/commit/eb17839bd32c8e5941c95757ad442382c7d85b35))
* **roadmap:** let a repo declare its roadmap and list it from GitHub issues in one call ([ba88023](https://github.com/toverux/cantrips/commit/ba880239f2d16502debd44b5ae8cb60673c90712))
* **roadmap:** mirror a feature folder to GitHub issues so its spec and tickets outlive it ([36336f0](https://github.com/toverux/cantrips/commit/36336f034fdc860808de34884747851dd7c1ebb4))
* **roadmap:** park a roadmap candidate met mid-task so a summary or an early end cannot lose it ([7c14465](https://github.com/toverux/cantrips/commit/7c14465a1af468e1b9cb742f17360480293ccd65))
* **setup-cantrips-loop:** offer the GitHub mirror at setup, with a look at what goes public first ([1cc63b3](https://github.com/toverux/cantrips/commit/1cc63b383456b5522cfe164c1f1db7125c84d8f9))
* **storage:** keep a mirrored feature in step with GitHub on its own, in a skill of its own ([899282d](https://github.com/toverux/cantrips/commit/899282d3278be451cae97b8162a122c54c6fb131))


### Bug Fixes

* **mod:** let the plugin pass validation by declaring AgentStatus inside the panel's contract ([7553b4b](https://github.com/toverux/cantrips/commit/7553b4bd8d646691f2d2b1f883a184f2abf8e5ec))
* **roadmap:** create labels on a tracker that has none ([da258ed](https://github.com/toverux/cantrips/commit/da258ed7207cba88b6979328c52e15e55b6056b2))
* **roadmap:** stop close telling the agent to add a Closes keyword for the issue it closes itself ([ad8496f](https://github.com/toverux/cantrips/commit/ad8496fd01dffa7ce261eb1c31fcecc4bf8ddb77))
* **storage:** drop the dash after a ticket's number from its mirrored issue title ([0a146db](https://github.com/toverux/cantrips/commit/0a146db5e2c8c1dd1f08d4041963811351fa3998))

## [4.0.0](https://github.com/toverux/cantrips/compare/v3.2.1...v4.0.0) (2026-10-30)


### ⚠ BREAKING CHANGES

* `/resolving-merge-conflicts` is removed.

### Features

* carry mattpocock/skills v1.3.2 and compound-engineering v3.33.2 into the forks ([62bd0e4](https://github.com/toverux/cantrips/commit/62bd0e4d898c86cfa0f571c6e5b9f7982611d1f2))
* **compound-refresh:** retire a solutions doc when its outside condition is met ([dcb6237](https://github.com/toverux/cantrips/commit/dcb6237a8c582458cae0a7edff1d8cdc5d81fcaa))
* **simplify:** protect the proving tests and prune tests and comments as upstream does ([78c8a1d](https://github.com/toverux/cantrips/commit/78c8a1de60fe825f0783669566a0043fc7353595))


### Bug Fixes

* **mod:** drop the ticket number from titles under the /tickets colon heading ([7db6870](https://github.com/toverux/cantrips/commit/7db6870c9cdd12a436f9d94dfeb048d82395e95b))
* **mod:** stop counting the tickets a ticket blocks as its blockers ([20fab1e](https://github.com/toverux/cantrips/commit/20fab1e6acfb32d625c1e998ff708ca82fd8247f))

## [3.2.1](https://github.com/toverux/cantrips/compare/v3.2.0...v3.2.1) (2026-10-29)


### Bug Fixes

* **mod:** find the gate run whatever spelling started the findings script ([a857682](https://github.com/toverux/cantrips/commit/a857682c472760b2aa1787822aee47e61c79185f))

## [3.2.0](https://github.com/toverux/cantrips/compare/v3.1.0...v3.2.0) (2026-10-28)


### Features

* **mod:** carry the loop's state through every compaction in place of a hand-copied keep list ([7db0e82](https://github.com/toverux/cantrips/commit/7db0e828daf6d4238721f7e0b74035a54ce5decf))
* **mod:** list the features in flight and learn the current feature from a loop tool ([7f0d29f](https://github.com/toverux/cantrips/commit/7f0d29f515a2068861bd5a2d86835439ec1a490a))
* **mod:** mirror the /review-gate run in the loop panel and flag one that stops or waits on you ([8471cb3](https://github.com/toverux/cantrips/commit/8471cb36ae69832f115b801e386535bc27a16541))
* **mod:** show the cantrips agents at work and the deputy's mode in the loop panel ([f5ed1f0](https://github.com/toverux/cantrips/commit/f5ed1f0944eb7525546f6aad052ca0bdb1e17e24))
* **mod:** show the loop's stage and ticket board in a pane beside the chat ([58c9f55](https://github.com/toverux/cantrips/commit/58c9f55b334247f2777274f77df677c8117ececa))


### Bug Fixes

* **deputy:** read the /deputy argument as the user's own words ([7a81a45](https://github.com/toverux/cantrips/commit/7a81a45e2d86ff679b71b8331457e7693f351a6f))
* **mod:** name the way back into an unfinished --loop run in the compaction keep list ([c818bbc](https://github.com/toverux/cantrips/commit/c818bbca513199f2f905e65ae536d7be61718823))
* **review-gate:** make the inline pass read the hunt list and the diff fresh ([358732c](https://github.com/toverux/cantrips/commit/358732ced302511eb02cf85482ed662db87289f7))
* **review-gate:** pick up an unfinished --loop run instead of wiping it on a relaunch ([8f93b71](https://github.com/toverux/cantrips/commit/8f93b71a588a0b8f9b877fb410c6eca80daab904))

## [3.1.0](https://github.com/toverux/cantrips/compare/v3.0.0...v3.1.0) (2026-10-18)


### Features

* **deputy:** add advisor mode, and dispatch the deputy at the first gate that needs the user ([9082ee0](https://github.com/toverux/cantrips/commit/9082ee079eaaf81263cb235ffa0f7675d5fd7483))
* **review-gate:** add --fsd, a hands-off --loop that waits only on what the user alone can settle ([c982525](https://github.com/toverux/cantrips/commit/c98252596df1db0718b41f47189152201dee376d))
* **review-gate:** price a delta round by what its batch changes, with inline reachable under every ceiling ([2618560](https://github.com/toverux/cantrips/commit/26185607980c3affc27d617cbf6e134a1b79f93e))
* **review-gate:** reach cited lines and stale references, sweep a rule once, note what was settled ([758c4fa](https://github.com/toverux/cantrips/commit/758c4fa36c79ce65efae45fab54c9f8a6e805002))
* **skills:** add /deputy, a stand-in that answers every round, gate and closing while you are away ([f19e9bd](https://github.com/toverux/cantrips/commit/f19e9bdba4ed1ce7c085121df09eddd8427626c4))
* **skills:** dispatch the review roles as plugin agents, each pinning its brief and model ([ef50cb1](https://github.com/toverux/cantrips/commit/ef50cb1c62011c344bd2660fa73494d397a423a8))


### Bug Fixes

* **agents:** say who summons each role, so sessions stop dispatching finders unasked ([5e7009c](https://github.com/toverux/cantrips/commit/5e7009c7f31282bbbf8550f5a730552985b4aa5f))
* **skills:** size tickets up, and point closings at /compound where they flagged material ([f3117a1](https://github.com/toverux/cantrips/commit/f3117a126e9028aecfe2671d0bc4c859e48dd397))

## [3.0.0](https://github.com/toverux/cantrips/compare/v2.7.0...v3.0.0) (2026-10-08)


### ⚠ BREAKING CHANGES

* **skills:** /review-gate no longer falls back to `bun` or `deno` for its script; it needs `node` 22.18 or later.
* **skills:** `low` no longer names the inline pass; pass `inline` for it.
* **skills:** on a harness without sub-agents, /review-gate above `low` and /spec's reread have no inline path left.
* **review-gate:** /review-gate now needs node 22.18 or later, bun or deno on PATH to run its findings script, and refuses to run without one.

### Features

* **review-gate:** hand later-round finders the disposition ledger's skipped and refuted entries as a do-not-re-raise list, and count novelty only after the arbiter ([8bab303](https://github.com/toverux/cantrips/commit/8bab3031e2b936ca151945e18cf64dc0949452ad))
* **review-gate:** hold the run's findings in a script that prints every report and paces the loop, so a run reads the same each time and --loop reaches green after one certifying pass ([c7aaa00](https://github.com/toverux/cantrips/commit/c7aaa0079940cdd566ac6b9a90067cd1336767c8))
* **review-gate:** land a fix to running code only once its failure scenario goes red on the unfixed code, so behaviour fixes stop resting on premises no case reproduces ([dd5ba9a](https://github.com/toverux/cantrips/commit/dd5ba9a5926d84eab2d406957d9af9f8b730b0ed))
* **skills:** cap /commit's subject at 100 characters and send the overflow to the body ([5e387a9](https://github.com/toverux/cantrips/commit/5e387a9b5511e98118690fd94a42ad48601a78af))
* **skills:** make /review-gate report a round's findings before it applies them, flag an edit made early, and report only rulings the arbiter gave ([a7d93f0](https://github.com/toverux/cantrips/commit/a7d93f063e70493c68c870c95b457946132b753d))
* **skills:** make /review-gate's arbiter name the facts each ruling rests on, and send a finding back once when the run's own evidence disproves one ([05b6538](https://github.com/toverux/cantrips/commit/05b653848dc217bf7da3e8de19d705f539c489fa))
* **skills:** rename /review-gate's inline pass to `inline` and make `low` one dispatched finder and verifier, so a small change gets an independent review without medium's fan-out ([1182eb6](https://github.com/toverux/cantrips/commit/1182eb66f75ea70abd05e4f12ded6f014b1808d7))
* **spec:** put every standing ADR to the user, reread the draft through a sub-agent and publish once, so a spec stops carrying decisions the user never made ([51fc8be](https://github.com/toverux/cantrips/commit/51fc8be764fa59936dd851dd0c1ad44e6d3c75e1))


### Bug Fixes

* **skills:** drop the fallbacks for a harness without sub-agents, since both supported harnesses spawn them, run them in parallel and in the background, and message one they spawned ([b0cd774](https://github.com/toverux/cantrips/commit/b0cd7743292d0a953f4eec8336b5cdcae381a8b7))

## [2.7.0](https://github.com/toverux/cantrips/compare/v2.6.0...v2.7.0) (2026-09-19)


### Features

* **review-gate:** add an arbiter that rules whether each finding is worth fixing, so --fix and --loop stop over-engineering ([4775c78](https://github.com/toverux/cantrips/commit/4775c78fdc7b6c6dbf76558518b2d26566367277))
* **skills:** carry the closing format in each pipeline skill and hand over a compact keep-list, so closings stop being improvised and resolve to the plugin's skills ([88aea7b](https://github.com/toverux/cantrips/commit/88aea7b30cb70ce181623ab07fea4b27ae2e1b0d))
* **skills:** sync the compound-engineering forks to v3.27.0 and give /compound-refresh an evidence bar for redundancy ([d7577f1](https://github.com/toverux/cantrips/commit/d7577f10112be2444dc18430abf44b7e210c31da))


### Bug Fixes

* **review-gate:** group verifiers by what one read covers, so the skill describes the pipeline runs actually take ([7ae9eed](https://github.com/toverux/cantrips/commit/7ae9eedadc641f92f541d70dc53b1f60d6827008))
* **review-gate:** stop the Simplification lens pointing into Reuse text its carrier never holds ([6b85ed7](https://github.com/toverux/cantrips/commit/6b85ed7920a859bb8d4545b9f3f067b99e477780))
* **simplify:** write each fix from the line in place and reread the prose the pass wrote ([8b7eee9](https://github.com/toverux/cantrips/commit/8b7eee9ef7177c041fac86988a967b7ffcaa7b8d))

## [2.6.0](https://github.com/toverux/cantrips/compare/v2.5.0...v2.6.0) (2026-09-03)


### Features

* **compound:** always load /writing-for-agents and write each learning to fit its neighbourhood ([f1c9a64](https://github.com/toverux/cantrips/commit/f1c9a648dd86dd32d567a5bdb84d23d4ced8a67f))
* **review-gate:** make --loop's green a certifying pass that surfaces nothing new, and state its control flow in sixteen lines ([50c7685](https://github.com/toverux/cantrips/commit/50c76855c76c07571fe779a2bc2f02172c817dfc))
* **review-gate:** run the medium mechanical-lens finder on the mid-tier model ([51e613d](https://github.com/toverux/cantrips/commit/51e613dece092bd6948294d5d4ad44b2ca768d37))

## [2.5.0](https://github.com/toverux/cantrips/compare/v2.4.0...v2.5.0) (2026-09-01)


### Features

* carry upstream's new behavior into /diagnosing-bugs, /commit and /simplify ([1d9efe4](https://github.com/toverux/cantrips/commit/1d9efe4cb7b2a5d2412810550950e20bcbcbdcdd))
* **review-gate:** tell a churning loop from a converging one ([f2462e8](https://github.com/toverux/cantrips/commit/f2462e8e07cc13bdbef22c9c08837132a8979f1d))


### Bug Fixes

* advance every fork's sync point to the current upstream releases ([c2a705f](https://github.com/toverux/cantrips/commit/c2a705f47e9e36431725876df57269ea8e3102d7))
* close four wording holes the review sweep found in shipped skills ([19ddbee](https://github.com/toverux/cantrips/commit/19ddbee92247179afacbdeac37023aa98bf86e29))
* **codebase-design:** keep the dispatch sentence to the systematic wording ([27b8e3e](https://github.com/toverux/cantrips/commit/27b8e3ed2ff8910307af137c2c2b206b6be04344))
* **commit:** name the staging and detached-HEAD prohibitions the fork had softened ([2762840](https://github.com/toverux/cantrips/commit/27628407dcc0fea813904911c2b3cfc26c62f7fc))
* **compound-refresh:** keep an unverifiable claim from being stripped in a merge ([cad16b3](https://github.com/toverux/cantrips/commit/cad16b3f7ff687577b8b3d55a833ac14bd2a59dc))
* **diagnosing-bugs:** read the standing decisions before designing the fix ([1b2d29b](https://github.com/toverux/cantrips/commit/1b2d29bcae1c76ed7b8aa6743414690b73669c8d))
* **grilling:** restore upstream's line breaks to the carried paragraphs ([b48cb85](https://github.com/toverux/cantrips/commit/b48cb85830a9ff22ea7a93a2dc1b226029ca0323))
* **handoff:** return the instruction paragraphs to upstream's text ([6c16488](https://github.com/toverux/cantrips/commit/6c164889446952cc37616e7f62145ecf21eeaedc))
* **improve-codebase-architecture:** restore upstream's line breaks to the carried paragraphs ([cddefac](https://github.com/toverux/cantrips/commit/cddefacb25c331019002d1f7730c1aeccb4507fb))
* **resolving-merge-conflicts:** return step 2 and the description to upstream's shape ([ffca0f5](https://github.com/toverux/cantrips/commit/ffca0f5b358f31c1b7ff343fa750867737932ff8))
* **review-gate:** carry the detector cues and consolidation gate a lone lens needs ([788eb79](https://github.com/toverux/cantrips/commit/788eb791203913785c0b26d3889332f864fc659c))
* **setup-git-guardrails:** drop the two glosses the reader never needed ([13a77c6](https://github.com/toverux/cantrips/commit/13a77c67d32bbdd30bbd06442ab00ee50f2bcb03))
* **setup-git-guardrails:** state what the shell pin buys before its fail-open caveat ([e7395b5](https://github.com/toverux/cantrips/commit/e7395b5de53b99aaeb8bf2ae30303f3a787d320f))
* **simplify:** run a lost fixer pass inline instead of losing the lens ([eedb749](https://github.com/toverux/cantrips/commit/eedb74951767bfccd3a9cbca7770fd7ef021ebeb))
* **spec:** restore upstream's seam-check sentence and the carried line breaks ([f502f32](https://github.com/toverux/cantrips/commit/f502f328d5b1a01e68c1506d48b81f6d5b6e7c44))
* **tdd:** read the standing decisions when nothing upstream has ([8c5e2a0](https://github.com/toverux/cantrips/commit/8c5e2a03ff189fe668d27a3c1959880bf531f4c4))
* **teach:** restore upstream's shape and line breaks to carried text ([dbe2780](https://github.com/toverux/cantrips/commit/dbe278040bd72e54635b2c640b99c85aebe08dba))
* **tickets:** keep upstream's line breaks so a sync conflicts by the sentence ([9b2badc](https://github.com/toverux/cantrips/commit/9b2badc0c6bce1493ddf52fe734f02f347cb9117))
* **writing-for-agents:** keep upstream's line breaks so a sync conflicts by the sentence ([3507b38](https://github.com/toverux/cantrips/commit/3507b38bfdab238e2f99b912f56f1357d7e29968))

## [2.4.0](https://github.com/toverux/cantrips/compare/v2.3.0...v2.4.0) (2026-08-09)


### Features

* **compound:** carry an ADR's status in frontmatter alongside its date and area ([bc659c8](https://github.com/toverux/cantrips/commit/bc659c84228615832fc8e161a8aa39a8c5d581a3))


### Bug Fixes

* **grilling:** lock presented questions so only user feedback can reshape them ([7cf09c4](https://github.com/toverux/cantrips/commit/7cf09c474868a370562899094b7703662aeb9239))

## [2.3.0](https://github.com/toverux/cantrips/compare/v2.2.0...v2.3.0) (2026-08-07)


### Features

* **skills:** add /afk to keep an idle session's prompt cache warm ([2f79e57](https://github.com/toverux/cantrips/commit/2f79e57348f5399b3ec97160a83e823333d321f6))
* **skills:** add /questionnaire for decisions only another person can settle ([881d016](https://github.com/toverux/cantrips/commit/881d016c2875b65a0162e2ef6f0dd10c8d1f46a1))
* **skills:** add /setup-git-guardrails across Claude Code and Codex CLI ([a38dad0](https://github.com/toverux/cantrips/commit/a38dad0fe94a3ec8093ad243604947dffe237a88))
* **skills:** fork /wait-what so a message that missed can be re-pitched ([46a33cf](https://github.com/toverux/cantrips/commit/46a33cf465ee867039cfc8f22889f5800b93c987))
* **skills:** reconcile the forks with upstream and widen the authoring standard past skills ([4d36b87](https://github.com/toverux/cantrips/commit/4d36b8749fe836d3130f06e3933cb8215917f590))

## [2.2.0](https://github.com/toverux/cantrips/compare/v2.1.0...v2.2.0) (2026-08-04)


### Features

* **skills:** drive the review gate to green with /review-gate --loop ([ce25390](https://github.com/toverux/cantrips/commit/ce2539074c994b0e8d64d3f5af8407b74f71cc3c))
* **skills:** name the two ways agent-facing prose fails without going stale ([099e8d1](https://github.com/toverux/cantrips/commit/099e8d19966eae48323c6419d79fea012bc8e2de))


### Bug Fixes

* **skills:** keep every sub-agent dispatch backgrounded ([f4a419d](https://github.com/toverux/cantrips/commit/f4a419d910b9a91e679562dbe5bb41a102c19a86))

## [2.1.0](https://github.com/toverux/cantrips/compare/v2.0.0...v2.1.0) (2026-08-02)


### Features

* **skills:** review what git does not track, and stop gating what an agent can judge ([395cf46](https://github.com/toverux/cantrips/commit/395cf46e64c4bc6bc474ed0fc5776fa8cd465566))
* **skills:** unify the two quality taxonomies and open /simplify to agent-facing prose ([0c434e7](https://github.com/toverux/cantrips/commit/0c434e77ac9ea57b7d13d360f2596c54d926fb08))


### Bug Fixes

* **skills:** word the flow-pointer reference so agents load the format instead of inventing one ([635b9d9](https://github.com/toverux/cantrips/commit/635b9d9bf90fde00aca4e31b07848a1a3f16bf09))

## [2.0.0](https://github.com/toverux/cantrips/compare/v1.0.0...v2.0.0) (2026-07-30)


### ⚠ BREAKING CHANGES

* docs/solutions/ is opt-in. A repo that has not run /setup-cantrips-loop neither reads nor writes it, and the same holds for the new docs/adr/ store.

### Features

* put the loop's storage behind a verb contract and add an opt-in ADR store ([3a6ebea](https://github.com/toverux/cantrips/commit/3a6ebea6240bedf175ad31ff8625fdeb7d249576))


### Bug Fixes

* **commit:** bound the message body and keep session process out of it ([8589dec](https://github.com/toverux/cantrips/commit/8589decdb7e69e80884b7a5307022ac9b7885b5a))
* **commit:** gate compound's written prose on a diff review before it enters a commit ([cca2730](https://github.com/toverux/cantrips/commit/cca27301bb0fff0b4b0488ed2c2123e6d3d22be7))
* **skills:** carry upstream deltas byte-identical and adopt the model-selection paragraph ([8c68726](https://github.com/toverux/cantrips/commit/8c68726464e94f36d455ac56b9d94835f66b0f12))
* **skills:** restore byte-identical upstream carriage across eleven forks ([5e4d4f6](https://github.com/toverux/cantrips/commit/5e4d4f67f3c0c571da7b345f97ebbb0a5be59b81))
* **skills:** sync compound-engineering forks with upstream v3.20.0 ([84745ba](https://github.com/toverux/cantrips/commit/84745ba2a5371144171749dff54d2ccc9351662f))

## 1.0.0 (2026-07-25)


### ⚠ BREAKING CHANGES

* the wards plugin is removed, and cantrips moves. Install it with `/plugin marketplace add toverux/cantrips` followed by `/plugin install cantrips@cantrips`.

### Features

* rebuild the repository as cantrips, a content-only skills plugin ([11877c1](https://github.com/toverux/grimoire/commit/11877c18e1d6066044f2b62d3ef160591afee2be))

## Changelog
