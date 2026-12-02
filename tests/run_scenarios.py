"""Scenario testing: new, realistic emails that are NOT in the training dataset.

These check how the model handles modern phishing styles. Results are printed as a
table for the report. Run from the project folder with:
    python tests/run_scenarios.py
"""
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import app  # noqa: E402

SCENARIOS = [
    # (id, description, expected, email text)
    ("S01", "Microsoft 365 password expiry", "Phishing",
     "Your Microsoft 365 password expires today. To keep using your mailbox, sign in and confirm "
     "your current password here: https://office365-account-check.com/login. If you do not act "
     "within 24 hours your account will be locked. IT Support"),
    ("S02", "Fake parcel redelivery fee", "Phishing",
     "We could not deliver your parcel today. Pay the redelivery fee of 1.99 GBP to rebook your "
     "delivery: https://bit.ly/redeliver-parcel. Parcels not rebooked within 48 hours are returned."),
    ("S03", "Fake tax refund", "Phishing",
     "You are eligible for a tax refund of 284.50 GBP. To receive your refund, submit your bank "
     "details and card number through the secure form: http://tax-refund-uk.net/claim"),
    ("S04", "Streaming payment failed", "Phishing",
     "Hi, we were unable to process your last payment and your membership has been suspended. "
     "Update your payment details now to restore access: http://netflx-billing.com/update"),
    ("S05", "CEO gift card request (no link)", "Phishing",
     "Are you at your desk? I need you to buy four 100 GBP gift cards for a client today. Keep this "
     "confidential, scratch the codes and send me photos as soon as possible. I'm in a meeting."),
    ("S06", "Crypto investment scam", "Phishing",
     "Congratulations! You have been selected for an exclusive bitcoin investment programme with "
     "guaranteed returns of 300% in 30 days. Reply with your details to claim your place."),
    ("L01", "University timetable change", "Legitimate",
     "Hi all, please note that Thursday's lecture has moved to room 2.14 from next week. The lab "
     "session is unchanged. Slides are on Aula as usual. Thanks, Dr Patel"),
    ("L02", "Colleague lunch plan", "Legitimate",
     "Hey, are you free for lunch on Friday? A few of us are going to the new place near the "
     "station around 12:30. Let me know if you want to join."),
    ("L03", "Dentist appointment reminder", "Legitimate",
     "This is a reminder of your dental appointment on Tuesday 15 December at 10:20. If you need "
     "to change it, please call the practice. We look forward to seeing you."),
    ("L04", "Project update to manager", "Legitimate",
     "Hi Sarah, quick update on the report: the data analysis is finished and I'm writing up the "
     "results section now. I should have a full draft to you by Wednesday. Thanks, Sam"),
    ("L05", "Order shipped", "Legitimate",
     "Thanks for your order. Your item has been dispatched and should arrive on Monday. You can "
     "track it from the Orders page in your account. Thank you for shopping with us."),
    ("L06", "Society newsletter", "Legitimate",
     "Welcome to this month's newsletter. We had a great turnout at the quiz night, and the next "
     "social is the winter walk on Saturday. Everyone is welcome, just turn up at 10am."),
]


def main():
    print(f"{'ID':<4} {'Scenario':<34} {'Expected':<11} {'Predicted':<11} {'Prob':>6}  Result")
    print("-" * 80)
    correct = 0
    for sid, desc, expected, text in SCENARIOS:
        r = app.analyse(text)
        ok = r["label"] == expected
        correct += ok
        print(f"{sid:<4} {desc:<34} {expected:<11} {r['label']:<11} {r['prob']:>5}%  {'PASS' if ok else 'FAIL'}")
    print("-" * 80)
    print(f"Correct: {correct}/{len(SCENARIOS)} ({correct / len(SCENARIOS):.0%})")


if __name__ == "__main__":
    main()
