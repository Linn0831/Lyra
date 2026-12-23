# Settings files for the looks

Each look has a settings file. These are the three looks' defaults, every setting with a note on what it takes:
[`default.toml`](default.toml) (standard), [`cute.toml`](cute.toml), [`star.toml`](star.toml).

1. Copy one and give it a name: `name = "My summer"` under the `look` line (optional; with a name the player also keeps it as a preset).
2. Change the lines you want. You can delete the rest: a line left out means the default.
3. Drop the file onto the player, or P > import.

A wrong line is named with its number and what it should be; that setting keeps the value it had and the other lines still count. **undo** in the
window brings back what was there before. An AI assistant can write such a file too, and put it on the player with `lyra_preset` (`open`). How the settings
window works: [docs/SETTINGS.md](../docs/SETTINGS.md).

## 中文

每个外观有一份设置文件。这里是三个外观的默认设置，每一行后面写着它是什么、能填什么：`default.toml` 标准、`cute.toml` 可爱、`star.toml` 星空。

1. 复制一份，可以起个名字：在 `look` 那行下面加 `name = "我的夏天"`（不写也行；写了名字，播放器会顺便存成一个方案）。
2. 改你要改的行，其他行可以删掉，没写的就是默认值。
3. 把文件拖到播放器上，或者 P > 导入。

写错的行会说是第几行、该填什么，那一项先用原来的值，其他行照常；窗口里的「复原」能回到换之前的样子。也可以让 AI 写一份，用 `lyra_preset` 的 `open` 放上去。
设置窗口怎么用：[docs/SETTINGS.zh-CN.md](../docs/SETTINGS.zh-CN.md)。

These files are written by `node tools/look-files.mjs` from the player itself; a test checks that they are up to date.
