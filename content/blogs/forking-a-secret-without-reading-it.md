Here is a fun contradiction to spend a summer on: **clone a running confidential VM/task into a brand-new confidential Realm, let the untrusted host kernel orchestrate the whole thing, and make sure the host never gets to read a single byte of memory or a single register along the way.**

That is what `syscall(504)` does across `rcsm-host-linux` and `rcsm-rmm`.

In normal Linux, `fork()` is already tricky. In [Arm CCA](https://www.arm.com/architecture/security-features/arm-confidential-compute-architecture), the host kernel sits in Normal World (NS-EL1) and physically *cannot* dereference Realm memory without tripping a granule protection fault in the GPT. It allocates every page the child will own, drives every RMI, and manages the scheduler, yet it has to stay completely blind to what it is copying.

The parent Realm consents from inside, the RMM copies every page between two Realm-owned pages, and the child wakes up from a register capsule the host cannot open, returning `x0 = 0` while the parent gets the child's PID.

---

## One Door Into the Realm

A Realm task never `eret`s back to user mode on the host. Where Linux would normally return to EL0, `ret_to_user` calls `rc_os_enter_realm()`, which fires a single SMC (`SMC_RMM_PICO_ENTER`, FID 79) that returns only when the task traps again.

**MOS** (the per-task OS) used to run at Realm EL1. Linking it directly into the RMM at R-EL2 with `HCR_TGE` set simplified everything: MOS's RSI calls became plain C calls into the RMM, and nothing host-owned has to be mapped into the Realm. A forked child maps **zero** Non-secure pages.

Host and RMM still exchange commands and exit metadata through three Non-secure shared structures (`async command ring`, per-CPU `sync command page`, and per-task `ptsk_ee`), all treated as hostile by the RMM (`smc_pico_enter()` copies commands out before validating them).

---

## Consent Is the One Step the Host Cannot Forge

Without consent, a malicious host could just call `FORK_BEGIN` on any Realm and copy it.

So consent lives behind `RSI_PICO_FORK_AUTHORIZE` (RSI 31), which does **not** exist in the host's RMI dispatch table. Only MOS running inside a Realm entry can call it.

Here is the subtle choreography:
1. The task calls `syscall(504)` and exits via `SVC`.
2. The host queues `TASK_EXPORT`, raises the queue fence, and re-enters the Realm with **`exit_type = IRQ`** (not `SVC`, otherwise MOS would complete syscall 504 with a fake return value and step past the `svc` instruction!).
3. MOS stops *before* running any user instruction, checks that the async ring is completely `RC_FREE`, asks the RMM to walk the task's stage-1 tables (`RSI 32 FORK_GRAPH`), writes the register capsule (`x0-x30`, `PC`, `PSTATE`, `SP_EL0`, `TPIDR_EL0`, FP/SIMD, signal state) into a Realm-owned `cap_buf` page (`RSI 33 FORK_CAPSULE`), and requests authorization (`RSI 31`).
4. The RMM re-walks the page graph and mints a single-use handle bound to **source Realm/task**, **page-graph digest & count**, **capsule digest**, and **`begin_epoch = run_epoch + 1`**.

That epoch check is unforgiving. Every FID 79 entry bumps `rcsm_rec_run_epoch`. Any extra Realm entry between consent and `FORK_BEGIN` invalidates the handle (and one copy-on-write fault in user code would change the graph digest anyway). The handle itself isn't a secret; what protects `BEGIN` is `fork_auth.valid`, which only the RSI path can set.

---

## `prepare()`: Build First, Then Freeze

Inside `copy_process()`, `rcsm_realm_fork_prepare()` does everything expensive and sleepable **before** freezing the parent (memory reclaim during a freeze could evict the parent's file-backed text, and a frozen task cannot fault it back). Inside the frozen window, allocations strictly use `GFP_NOWAIT`.

The sequence runs:
1. `build_dest()` builds the child Realm with an empty stage-1 root (`RMI_PICO_S1TT_CREATE`).
2. `BEGIN` verifies handle, owner, digests, and epoch, then freezes the source.
3. `copy_all()` copies every allowlisted page, one RMI per page.
4. `copy_capsule()` copies the register capsule from `cap_buf`.
5. `SEAL` confirms every allowlist entry was consumed **exactly once**, folds the copy-set measurement into the child's RIM, activates the Realm, and records lineage.
6. `GATE` flips the child from `INIT` to `READY` (`run.c` refuses to enter anything that isn't `READY`, enforced by the RMM rather than host goodwill).
7. `init_realm_mos()` starts MOS in the child.
8. `END` thaws the parent.

The child imports the capsule, sets `x0 = 0`, and runs. The parent returns the child's PID.

---

## Why the Host Never Sees a Single Byte

The host allocates every page the child owns, and it still can't read one. Four pieces lock it down:

1. **The bytes stay in Realm PAS.** Sources are `DATA` pages in Realm A; destinations must already be `DELEGATED` (EL3 flipped the GPT entry and zeroed the page). The copy is a `memcpy` inside the RMM with **no NS bounce page**. A host read through its linear map takes a granule protection fault.
2. **The host cannot name the source.** It passes the child's stage-1 root, a VA, and a destination PA. The RMM looks up the source PA in the allowlist it built from Realm A's own tables. `FORK_VERIFY_NEXT` even tells the host which VA comes next.
3. **Registers never touch NS memory.** Earlier in development the capsule lived on an NS page (which exposed every register to the host). Now MOS exports it into Realm-owned `cap_buf`, registers its address via RSI 33, and `CAPSULE_CREATE_COPY` reads that RMM-recorded address directly.
4. **Nothing comes back readable.** Failed copies, data destroys, and table destroys all zero pages before returning them to `DELEGATED`, before `UNDELEGATE` ever hands a page back to the host.

Integrity rides on a separate track: the copy set is measured into the child's RIM at `SEAL`, so a host that added or swapped a page produces a different measurement. Two forks of the same source measure identically.

---

## Known Gaps (Because Real Systems Have Them)

- **Host-side fence check is advisory on the syscall path:** `fence_quiesced` isn't checked in `realm-fork.c` yet; MOS's empty-ring check before consent is the real enforcement.
- **`END_COMMIT` is currently refused:** the parent gets thawed by the `END_ABORT` right after it, which works, though the trace looks like an aborted fork.
- **Per-task callback ring is dormant:** MOS consumes it, no host code fills it yet.
- **Consent costs an extra Realm entry:** roughly half of fork time on the FVP model. Minting consent directly inside syscall 504's existing `SVC` exit would shave that whole entry off.

And the end-to-end test (`./rr_task_n ./realm-fork`) passes when the child calls RSI 34 from inside and proves it is running in a different Realm ID than its parent.
