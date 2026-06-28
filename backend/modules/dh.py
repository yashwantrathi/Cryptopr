def dh_exchange(p, g, a, b):
    """
    Simulates Diffie-Hellman and a MITM attack.
    """
    A = pow(g, a, p)
    B = pow(g, b, p)
    
    # Normal Secret
    secret_A = pow(B, a, p)
    secret_B = pow(A, b, p)
    
    # MITM Attack (Eve intercepts and uses her own private key e)
    e = 4  # Eve's arbitrary private key
    E = pow(g, e, p)
    
    # Eve shares E with Alice (pretending to be Bob)
    # Eve shares E with Bob (pretending to be Alice)
    mitm_secret_A_Eve = pow(E, a, p)
    mitm_secret_B_Eve = pow(E, b, p)
    
    # Alice thinks she shares secret with Bob, but shares with Eve
    # Bob thinks he shares secret with Alice, but shares with Eve
    
    return {
        "normal": {
            "A_public": A,
            "B_public": B,
            "shared_secret": secret_A
        },
        "mitm": {
            "Eve_public": E,
            "Alice_computed_secret": mitm_secret_A_Eve,
            "Bob_computed_secret": mitm_secret_B_Eve,
            "Eve_computed_secret_with_Alice": pow(A, e, p),
            "Eve_computed_secret_with_Bob": pow(B, e, p)
        }
    }
