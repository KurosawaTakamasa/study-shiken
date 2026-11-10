# sec-0009 の検証：週は日曜日始まり。時刻を「週の始まりからの時間」で表し，バックアップを並べて復旧を計算する。
days = ["日", "月", "火", "水", "木", "金", "土"]
backups = []  # (取得時刻[時], 種類)
for d in range(7):
    backups.append((d * 24 + 22, "full" if d == 0 else "inc"))
# 前の週の分（ある週の日曜22時より前の故障に備える。今回は使われない）
backups = [(t - 168, k) for t, k in backups] + backups
fail = 4 * 24 + 10  # 木曜日の10時
done = [b for b in backups if b[0] < fail]          # 22時台に完了するので，故障前に完了したもの
last_full = max(i for i, b in enumerate(done) if b[1] == "full")
need = done[last_full:]                              # フル＋その後の増分を全部
hours = sum(4.0 if k == "full" else 0.5 for _, k in need)
t = need[-1][0]
point = f"{days[(t // 24) % 7]}曜日の{t % 24}時"
print(point, hours)
choices = {"ア": ("木曜日の10時", 4.5), "イ": ("木曜日の10時", 5.5), "ウ": ("水曜日の22時", 4.5),
           "エ": ("水曜日の22時", 5.5), "オ": ("火曜日の22時", 5.0)}
hit = [c for c, v in choices.items() if v == (point, hours)]
print(hit); assert hit == ["エ"]
