import unittest
from build_beta import configure

S="const SB={url:'https://ftzlgvnrymvvynlgmooi.supabase.co',key:'old'};"
U="https://newexample.supabase.co"
K="sb_publishable_example"
O="https://beta.example"
class BuildTest(unittest.TestCase):
    def test_replacement(self):
        out=configure(S,U,K,O)
        self.assertIn(U,out)
        self.assertNotIn("ftzlgvnrymvvynlgmooi",out)
    def test_legacy(self):
        with self.assertRaises(ValueError): configure(S,"https://ftzlgvnrymvvynlgmooi.supabase.co",K,O)
    def test_secret(self):
        with self.assertRaises(ValueError): configure(S,U,"sb_secret_example",O)
    def test_duplicate(self):
        with self.assertRaises(ValueError): configure(S+S,U,K,O)
    def test_shared_origin(self):
        with self.assertRaises(ValueError): configure(S,U,K,"https://owner.github.io")
if __name__=="__main__": unittest.main()
