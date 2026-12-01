################################################
# Author                : DINESHKUMAR A
# Created Date          : 01st DEC, 2026
# Last Date Modified    : 01st DEC, 2026
# Last Modified By      : DINESHKUMAR A
# Description           : Structured API errors for reservation routes
################################################


class APIError(Exception):

    def __init__(self, status_code: int, code: str, message: str):
        super().__init__(message)
        self.status_code = status_code
        self.code = code
        self.message = message
