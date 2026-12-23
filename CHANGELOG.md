# Changelog

## [0.9.0](https://github.com/codalio/codalio-blueprint/compare/v0.8.0...v0.9.0) (2026-12-23)


### Features

* add bug-ticket skill ([#60](https://github.com/codalio/codalio-blueprint/issues/60)) ([2bcf37b](https://github.com/codalio/codalio-blueprint/commit/2bcf37b24642e965e6b3737348f40c166460289c))
* add ticket-plan skill ([#59](https://github.com/codalio/codalio-blueprint/issues/59)) ([7747722](https://github.com/codalio/codalio-blueprint/commit/774772250f1b539215fef0502039f86cf28a692b))
* **code-to-prd:** send the reconstructed PRD to Codalio when asked ([#46](https://github.com/codalio/codalio-blueprint/issues/46)) ([f25c94e](https://github.com/codalio/codalio-blueprint/commit/f25c94ed863f806a7b071f1b4f63892f19bf4791))


### Bug Fixes

* **bug-ticket:** don't write a second ticket for a bug already being fixed ([#64](https://github.com/codalio/codalio-blueprint/issues/64)) ([fbeda84](https://github.com/codalio/codalio-blueprint/commit/fbeda847c8a4e17f5ee7b886cc0be4e3a7593fc7))
* **ticket-plan:** keep started and finished tickets unchanged ([#63](https://github.com/codalio/codalio-blueprint/issues/63)) ([75af556](https://github.com/codalio/codalio-blueprint/commit/75af556f8624cff8b703944c9adb17ee38876310))

## [0.8.0](https://github.com/codalio/codalio-blueprint/compare/v0.7.2...v0.8.0) (2026-12-16)


### Features

* add ChatGPT upload and fix Gemini install steps ([#56](https://github.com/codalio/codalio-blueprint/issues/56)) ([f0d6a7b](https://github.com/codalio/codalio-blueprint/commit/f0d6a7b0d991d02912d381847ef8e2e98aae6ac7))

## [0.7.2](https://github.com/codalio/codalio-blueprint/compare/v0.7.1...v0.7.2) (2026-12-15)


### Bug Fixes

* describe tools in words so Claude's plugin directory accepts the skills ([#53](https://github.com/codalio/codalio-blueprint/issues/53)) ([b7780e9](https://github.com/codalio/codalio-blueprint/commit/b7780e9c974c78ce953efee6436f83f5d6a400cc))

## [0.7.1](https://github.com/codalio/codalio-blueprint/compare/v0.7.0...v0.7.1) (2026-12-15)


### Bug Fixes

* remove the Codalio closing link and add a focused blueprint-review plugin ([#51](https://github.com/codalio/codalio-blueprint/issues/51)) ([2d7e6a5](https://github.com/codalio/codalio-blueprint/commit/2d7e6a529a1a8b97a96e26185f1a8bab4e0884f0))

## [0.7.0](https://github.com/codalio/codalio-blueprint/compare/v0.6.0...v0.7.0) (2026-12-14)


### Features

* **directory:** add a   plugins/codalio-blueprint folder for Claude's plugin   directory ([#49](https://github.com/codalio/codalio-blueprint/issues/49)) ([31f0afc](https://github.com/codalio/codalio-blueprint/commit/31f0afc3601c887ba462ee703f226028a1c52eb6))
* **productivity-metrics:** collect data with   git and gh commands instead of a script ([#48](https://github.com/codalio/codalio-blueprint/issues/48)) ([3b98151](https://github.com/codalio/codalio-blueprint/commit/3b981516b71ab8b3f679ad9f4e34b3e553665c44))

## [0.6.0](https://github.com/codalio/codalio-blueprint/compare/v0.5.0...v0.6.0) (2026-12-10)


### Features

* add the Blueprint pane, a Claude Code mod for the skills ([#45](https://github.com/codalio/codalio-blueprint/issues/45)) ([86c6d55](https://github.com/codalio/codalio-blueprint/commit/86c6d550b8a131c6eb07f179d4a3893749786800))
* **manifests:** add root plugin.json and keep every manifest in sync ([#42](https://github.com/codalio/codalio-blueprint/issues/42)) ([424c26b](https://github.com/codalio/codalio-blueprint/commit/424c26b75938a37cf5f9f13375a9dc043b774297))
* run the planning skills in Claude and Gemini chat apps ([#43](https://github.com/codalio/codalio-blueprint/issues/43)) ([e742a8c](https://github.com/codalio/codalio-blueprint/commit/e742a8cafb9e80be853efd8ad4d4bb8ada685a0e))
* **skills:** sharpen planning, review and metrics skills ([#47](https://github.com/codalio/codalio-blueprint/issues/47)) ([4c55a50](https://github.com/codalio/codalio-blueprint/commit/4c55a502940b201e46081dfcdc55b8ed169d9c90))

## [0.5.0](https://github.com/codalio/codalio-blueprint/compare/v0.4.0...v0.5.0) (2026-11-24)


### Features

* **skills:** add code-quality skill ([#31](https://github.com/codalio/codalio-blueprint/issues/31)) ([304f2d6](https://github.com/codalio/codalio-blueprint/commit/304f2d6f1ec871f4c2543055fcf8f3182896836f))
* **skills:** add engineering review and realistic gate rules to code-quality ([#34](https://github.com/codalio/codalio-blueprint/issues/34)) ([dc8a928](https://github.com/codalio/codalio-blueprint/commit/dc8a92864cbd60a378c4868d8ef2b27d31df8698))
* **skills:** add productivity-metrics skill ([#30](https://github.com/codalio/codalio-blueprint/issues/30)) ([7e90572](https://github.com/codalio/codalio-blueprint/commit/7e905722133f8e9ba6f031a005c46317be2c5143))


### Bug Fixes

* **skills:** make code-quality smell density a warning, not a gate failure ([#35](https://github.com/codalio/codalio-blueprint/issues/35)) ([f2de020](https://github.com/codalio/codalio-blueprint/commit/f2de020f3fb66be1e859b142463af2a628817754))

## [0.4.0](https://github.com/codalio/codalio-blueprint/compare/v0.3.1...v0.4.0) (2026-09-11)


### Features

* add efficient-coding skill ([#25](https://github.com/codalio/codalio-blueprint/issues/25)) ([fb6e242](https://github.com/codalio/codalio-blueprint/commit/fb6e242e4c7f2320655f554660169ef116e1c0fa))
* add regression-analysis skill ([#26](https://github.com/codalio/codalio-blueprint/issues/26)) ([8b126fe](https://github.com/codalio/codalio-blueprint/commit/8b126fe45e6f389596d45a980de8b49fbee84c5d))
* add secure-coding skill ([#24](https://github.com/codalio/codalio-blueprint/issues/24)) ([3075d87](https://github.com/codalio/codalio-blueprint/commit/3075d87a1627b8b86db2a14f47a66469583db1e3))
* add test-planning skill ([#27](https://github.com/codalio/codalio-blueprint/issues/27)) ([01a99e4](https://github.com/codalio/codalio-blueprint/commit/01a99e4493b1414e3577866c264eb28c5eee4a6d))

## [0.3.1](https://github.com/codalio/codalio-blueprint/compare/v0.3.0...v0.3.1) (2026-09-02)


### Bug Fixes

* **docs:** plugin installation command for codalio-blueprint ([#18](https://github.com/codalio/codalio-blueprint/issues/18)) ([526e6b8](https://github.com/codalio/codalio-blueprint/commit/526e6b8fe29f9b6fdacef824bf9df72b19488ff5))

## [0.3.0](https://github.com/codalio/codalio-blueprint/compare/v0.2.0...v0.3.0) (2026-08-07)


### Features

* add arch-evaluation skill ([#11](https://github.com/codalio/codalio-blueprint/issues/11)) ([c96034e](https://github.com/codalio/codalio-blueprint/commit/c96034e2131a16a729c195e09ed061bb09aca612))
* add code-to-prd skill ([#13](https://github.com/codalio/codalio-blueprint/issues/13)) ([6de15cd](https://github.com/codalio/codalio-blueprint/commit/6de15cd4558706cbee03ee6b965b86301213d406))
* add doc-generation skill ([#12](https://github.com/codalio/codalio-blueprint/issues/12)) ([cf3181f](https://github.com/codalio/codalio-blueprint/commit/cf3181f76ec41ee486467670e43d338611b01b2b))
* add gtm-plan skill ([#10](https://github.com/codalio/codalio-blueprint/issues/10)) ([0748c98](https://github.com/codalio/codalio-blueprint/commit/0748c98ac58afe0721bec233f197542ca1df7d5a))
* add mvp-checklist skill ([#9](https://github.com/codalio/codalio-blueprint/issues/9)) ([e0b512a](https://github.com/codalio/codalio-blueprint/commit/e0b512a419abd09b3fd9ddb889f65a6261b95f46))

## [0.2.0](https://github.com/codalio/codalio-blueprint/compare/v0.1.0...v0.2.0) (2026-08-07)


### Features

* add manifest validation CI ([#3](https://github.com/codalio/codalio-blueprint/issues/3)) ([7f55c4c](https://github.com/codalio/codalio-blueprint/commit/7f55c4cc44ec1b2661c3a3e828856854aefe0449))
* add per-host plugin manifests ([#2](https://github.com/codalio/codalio-blueprint/issues/2)) ([1dc8596](https://github.com/codalio/codalio-blueprint/commit/1dc8596686258d74e71d0e5f15d8b2a5c243f0e7))
* add prd-builder skill ([#1](https://github.com/codalio/codalio-blueprint/issues/1)) ([15d0b1d](https://github.com/codalio/codalio-blueprint/commit/15d0b1d11c73a77c28fc6b4825e2dbfc216cf657))
