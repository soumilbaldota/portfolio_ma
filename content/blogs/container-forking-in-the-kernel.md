Calling `fork()` on a single process is a solved problem. Calling `fork()` on an entire running container is a completely different beast.

Usually, people fake it from userspace. You freeze the container, dump its memory and state to disk with something like CRIU, spin up a fresh set of namespaces, restore everything back into RAM, and quietly hope every socket, pipe, and thread wakes up remembering who it is.

I wanted to skip the round trip to disk and ask a simpler, slightly reckless question: **what if the kernel itself just knew how to fork a container?**

That turned into a three-layer stack spanning the Linux kernel, `runc`, and a tiny Go daemon:

- **Linux ([6.18-superfork-qemu](https://github.com/soumilbaldota/linux/tree/6.18-superfork-qemu)):** 14 commits, 65 files changed, and a brand-new syscall (`SYS_SUPERFORK = 470`) living in `kernel/superfork/`.
- **[runc](https://github.com/soumilbaldota/runc):** a `superfork` subcommand that packs up the container bundle, cgroup paths, namespace paths, btrfs snapshot args, and up to 64 handoff file descriptors into `ContainerConfig`, records step timings, and calls straight into syscall `470`.
- **[superforkd](https://github.com/soumilbaldota/superforkd):** a small Go daemon sitting on `/run/runc/superforkd.sock` so anything in userspace can ask for a fork with one clean line of text.

---

## Cloning a Whole Tiny World

A running process doesn't live in a vacuum. It lives inside a tangled web of promises the kernel made to it.

When you clone a whole container tree, you have to freeze every task in place, snapshot its root filesystem on the spot with btrfs, and copy the tree without flattening its family dynamics. Sibling threads that shared credentials (`cred *`) or filesystem state (`fs_struct *`) in the original container have to keep sharing those exact relationships in the clone, while tasks with private copies stay private.

Then come the PIDs. Inside the clone's own PID namespace, a waiting parent calling `wait4` expects to see its *clone's* child PID, not the host's. Every `procfs` handle and `pidfd` needs that same translation too, or the new container wakes up with amnesia.

---

## The Monster File: 4,247 Lines of `fd.c`

If you want to know where the real pain lives in container cloning, look at file descriptors. A real container holds open Unix sockets, pipes, FIFOs, `epoll` loops, `eventfd`, `signalfd`, `inotify`, `io_uring`, and live device handles.

`kernel/superfork/fd.c` ended up at **4,247 lines** because every single kind of FD has its own personality:

- **Pipes and Unix socket pairs** have to come back with the exact same `O_NONBLOCK` flags, direction, socket type, and `O_DIRECT` mode on each end.
- **Unix listeners** owned by the container need to rebind inside the clone's own mount namespace, while external containerd sockets get safely redirected to private `/run/sf-...` paths so the twin containers don't step on each other.
- **Event loops and async rings** (`epoll`, `eventfd`, `signalfd`, `inotify`, `io_uring`) all need their own hooks to keep working after the split.

Every time you forget one tiny flag on one half of a pipe, something in userspace hangs silently and makes you stare at a terminal for an hour.

---

## Yes, It Even Forks Kata Containers

Once regular containers are cool, the obvious next question is: *what if the container is actually a whole microVM?*

That is where **Kata Containers** enter the picture. Alongside normal tasks, `internal.h` explicitly recognizes `containerd-shim` and `virtiofsd`. Across `kernel/superfork/kvm.c`, `arch/x86/kvm/x86.c`, `arch/arm64/kvm/arm.c`, and `virt/kvm/`, the syscall clones KVM guest state, `eventfd` wiring, and `irqchip` state so the forked container can wake up carrying its own VM shadow.

---

## Staying Sane While Debugging a Kernel

When a syscall clones namespaces, threads, sockets, and KVM guests all at once, `printk` quickly becomes a firehose nobody wants to read.

Late in the branch I stripped out the noisy logs and wired up proper tools: dedicated **tracepoints** (`include/trace/events/superfork.h`), **function-level bpftracing**, and a single `superfork_debug_enabled(task)` gate shared across `rseq.c`, `signal.c`, and `exit.c` so I could watch exactly the clone I cared about without drowning in noise.

---

## One Small Door From Userspace

Calling a custom syscall by hand isn't fun, so **[superforkd](https://github.com/soumilbaldota/superforkd)** acts as the front desk. It runs under `systemd`, listens on `/run/runc/superforkd.sock`, checks that container IDs and state directories look sane, optionally passes `--handoff-fds`, and fires off:

```bash
runc --root <root> superfork --src_bundle <src> --dest_bundle <dest> [--handoff-fds <fds>] <source-id> <new-id> --detach
```

If everything lines up, it replies with `OK <new-id>` and a brand-new container (or Kata VM) is alive.

---

## Looking Back

Hacking inside the Linux kernel is humbling in the best way. Every subsystem leans on five others, and fixing one subtle bug in cred sharing usually shines a flashlight on another one hiding in `procfs` or a socket pair.

It's research code, not something I'd drop into a bank's servers tomorrow. Still, watching a whole container split into two right inside the kernel is easily one of the coolest things I've ever built.
