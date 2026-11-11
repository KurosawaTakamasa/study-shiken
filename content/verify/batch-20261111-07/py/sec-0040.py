"""
sec-0040：図1の通知の条件（掲載～無効化の間・K2使用・B社IP以外・顧客情報の参照・成功）で表1のログを絞り込む。
"""
from datetime import datetime
from pseudo import report

START, END = datetime(2026, 11, 5, 10, 0), datetime(2026, 11, 6, 15, 0)
B_IPS = {"198.51.100.10", "198.51.100.11"}
LOG = [
    ("(一)", datetime(2026, 11, 5, 9, 40), "198.51.100.10", "顧客情報の参照", "C-101", "成功"),
    ("(二)", datetime(2026, 11, 5, 13, 15), "203.0.113.77", "顧客情報の参照", "C-102", "成功"),
    ("(三)", datetime(2026, 11, 5, 13, 20), "203.0.113.77", "予約の登録", "C-103", "成功"),
    ("(四)", datetime(2026, 11, 6, 8, 5), "198.51.100.11", "顧客情報の参照", "C-104", "成功"),
    ("(五)", datetime(2026, 11, 6, 11, 50), "198.51.100.12", "顧客情報の参照", "C-105", "成功"),
    ("(六)", datetime(2026, 11, 6, 15, 30), "192.0.2.33", "顧客情報の参照", "C-106", "拒否"),
]
targets = {c for _, t, ip, api, c, r in LOG
           if START <= t <= END and ip not in B_IPS and api == "顧客情報の参照" and r == "成功"}
OPTIONS = {
    "ア": {"C-102"},
    "イ": {"C-102", "C-103"},
    "ウ": {"C-102", "C-105"},
    "エ": {"C-102", "C-103", "C-105"},
    "オ": {"C-102", "C-105", "C-106"},
    "カ": {"C-101", "C-102", "C-104", "C-105"},
}
correct, notes = [], {}
for m, s in OPTIONS.items():
    ok = s == targets
    notes[m] = f"{sorted(s)}：{'一致' if ok else '通知の対象 ' + str(sorted(targets)) + ' と不一致'}"
    if ok:
        correct.append(m)
print("通知の対象", sorted(targets))
report(correct, notes)
