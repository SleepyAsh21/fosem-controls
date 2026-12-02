# Screenshot-to-Code Precision

A Codex skill for recreating interfaces from screenshots, mockups, and screen recordings with a disciplined inspect → specify → implement → screenshot → compare → refine workflow.

## Install in a repository

Copy the `screenshot-to-code-precision` folder into your repository at:

```text
.agents/skills/screenshot-to-code-precision/
```

The resulting path should contain `SKILL.md` and `agents/openai.yaml`.

## Install for your user account

For a user-level skill, copy the folder into the Codex user skills directory supported by your Codex installation (commonly `~/.agents/skills/` or the location documented by your current Codex version).

## Use it

In Codex, explicitly invoke:

```text
$screenshot-to-code-precision Recreate the attached screenshot in the existing project. Match the reference closely, run the app, inspect a screenshot at the same viewport, and iterate on the largest mismatches.
```

Codex may also invoke it automatically when the request matches the skill description. If it does not appear after copying, restart Codex or refresh the skills list.

## Important

This skill reproduces the *workflow and goals* of screenshot-to-code tools; it is not the original `screenshot-to-code` source code and does not bundle that project's implementation or model/API integrations. Actual accuracy depends on the quality of the reference, assets, available browser/screenshot tools, and the model.
