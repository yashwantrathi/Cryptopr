import sys
import os
import unittest

sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from modules.investigator import investigate_cipher
from modules.vigenere import break_vigenere

class TestCryptoCorrectness(unittest.TestCase):

    def test_caesar_pangram(self):
        ciphertext = "WKHTXLFNEURZQIRAMXPSVRYHUWKHODCBGRJ"
        result = investigate_cipher(ciphertext)
        self.assertEqual(result['top_cipher'], 'caesar', f"Failed to detect Caesar for pangram. Detected: {result['top_cipher']}")
        
    def test_vigenere_cryptanalysis_long(self):
        ciphertext = "LXFOPVEFRNHRMHGLGWOGOEIBNEXMQXLXPOJY"
        result = break_vigenere(ciphertext, 5)
        self.assertEqual(result['key'], "LEMON", f"Vigenere Failed to find LEMON key for length 36 string. Found: {result['key']}")
        self.assertTrue(result['plaintext'].startswith("ATTACKATDAWN"), "Plaintext did not match ATTACKATDAWN")
        
    def test_vigenere_cryptanalysis_short(self):
        from modules.vigenere import full_vigenere_analysis
        ciphertext = "LXFOPVEFRNHR"
        result = full_vigenere_analysis(ciphertext)
        self.assertEqual(result['recovered_key'], "LEMON", f"Vigenere Failed to find LEMON key via dictionary fallback. Found: {result['recovered_key']}")
        self.assertTrue(result['recovered_plaintext'].startswith("ATTACKATDAWN"), "Plaintext did not match ATTACKATDAWN")

if __name__ == "__main__":
    unittest.main()
