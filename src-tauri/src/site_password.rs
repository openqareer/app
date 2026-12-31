//! B1013: a password of its own for every employer site. Nobody types it, so it
//! holds only characters that sites accept and that read clearly when shown.

const LOWER: &[u8] = b"abcdefghijkmnpqrstuvwxyz";
const UPPER: &[u8] = b"ABCDEFGHJKLMNPQRSTUVWXYZ";
const DIGITS: &[u8] = b"23456789";
const SPECIAL: &[u8] = b"!@#$%^&*";
const CLASSES: [&[u8]; 4] = [LOWER, UPPER, DIGITS, SPECIAL];
const LENGTH: usize = 20;

/// An index below `len` without the bias of a plain remainder.
fn index(len: usize) -> Result<usize, String> {
    let limit = 256 - 256 % len;
    loop {
        let mut byte = [0_u8; 1];
        getrandom::fill(&mut byte).map_err(|_| "random_unavailable")?;
        if usize::from(byte[0]) < limit {
            return Ok(usize::from(byte[0]) % len);
        }
    }
}

/// All four classes are present and no character stands twice in a row: the
/// strictest of the rules read on the sites so far.
fn fits(password: &[u8]) -> bool {
    CLASSES
        .iter()
        .all(|class| password.iter().any(|byte| class.contains(byte)))
        && password.windows(2).all(|pair| pair[0] != pair[1])
}

pub fn generate() -> Result<String, String> {
    let alphabet = CLASSES.concat();
    loop {
        let password = (0..LENGTH)
            .map(|_| index(alphabet.len()).map(|at| alphabet[at]))
            .collect::<Result<Vec<u8>, String>>()?;
        if fits(&password) {
            return String::from_utf8(password).map_err(|_| "random_unavailable".to_string());
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::collections::BTreeSet;

    #[test]
    fn every_password_is_new_and_meets_the_rules() {
        let made: BTreeSet<String> = (0..500).map(|_| generate().unwrap()).collect();
        assert_eq!(made.len(), 500);
        assert!(made
            .iter()
            .all(|one| one.len() == LENGTH && fits(one.as_bytes())));
    }

    #[test]
    fn the_rules_refuse_a_missing_class_and_a_repeat() {
        assert!(fits(b"aB2!"));
        assert!(!fits(b"aB2c"));
        assert!(!fits(b"aaB2!"));
    }
}
