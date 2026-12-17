# BTE V2 — repository development instructions

## Mandatory grounding
Before planning, designing, implementing, reviewing, testing or releasing any BTE V2 change, read [DESIGN-PRINCIPLES.md](DESIGN-PRINCIPLES.md) in full. It records the owner's enduring design principles and lessons from BTE Classic. Apply the applicable LL01–LL12 controls and record evidence in the relevant issue/PR. Reference [integrated acceptance #1](https://github.com/andyvids-ai/BTE-V2/issues/1) and [lessons control register #9](https://github.com/andyvids-ai/BTE-V2/issues/9).

Protect the independent Classic production baseline. Work in isolated V2 scope; audit existing code before redevelopment; use shared contracts/components; preserve prior accepted behaviour. Verify all critical gates before release; failures are HOLD, not acceptance. Do not silently weaken a principle, fabricate evidence, expose secrets or bypass owner decisions. Use DMAIC proportionately and LPO exception-led governance; routine verification remains engineering responsibility.

For any conflict or new lesson, document the proposed charter amendment and obtain owner direction before departing from the adopted principles. Keep the charter and acceptance traceability current.
