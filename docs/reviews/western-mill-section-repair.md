# Western Mill Terrace: reclaim the tollgates

Only the Long Siege P09 plan has this change. Each of the ruined haul-road and sled-notch gates has a separate arch and two curtain ends. The broken brickwork occupies the future structures' world positions, appears in scout sight before founding, and does not block movement. Found at the mill and bring the hero within five tiles; click/tap an individual ruin to spend its displayed tier-one cost. Defend-stance ranged troops board repaired curtain ends; they cannot board unbought rubble. Restoring the arch does not repair its neighbors. The ordinary construction and later upgrade paths remain available.

A new-save millSections flag selects independent plot IDs only on new flagships. Saves from the grouped-gate version and earlier no-gate saves retain their old topology. Guest input delegates only the section ID, with the sender seat bound by transport, and the simulation checks ownership of the mill plan, range, price, tier and hero availability. Protocol compatibility with a public rollout must be versioned at integration; this is local-only.

Regression: node --test tests/{mill-wall-walk,western-mill-ruin,multiplayer-command}.test.mjs

Browser path: QA_OUTPUT=<directory> node scripts/mill-section-proof.mjs
The capture launches the selectable Long Siege, walks from the normal spawn by command with accelerated simulation ticks, founds with the normal proximity handler and clicks visible rubble via browser pointer input. No free resources, direct construction, hero teleport, or scene-state replacements. Overview camera changes are for comparison. The report separates an actual perimeter rebuild from remaining colony development; reaching tier one is not maximal upgrading.
