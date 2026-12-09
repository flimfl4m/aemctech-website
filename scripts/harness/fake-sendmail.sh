#!/bin/sh
# Nothing is ever sent: each message is added to qa/mail/capture.eml.
{ echo "=====MESSAGE===== $*"; cat; echo; } >> /mail/capture.eml
