import { useState, useEffect } from 'react';
import { ethers } from 'ethers';
import { StandardMerkleTree } from "@openzeppelin/merkle-tree";
import electionAbi from './utils/Election.json';
import './App.css';

const contractAddress = "0x5FbDB2315678afecb367f032d93F642f64180aa3"; 

const votersWhitelist = [
  "0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266", 
  "0x70997970C51812dc3A010C7d01b50e0d17dc79C8",
  "0x3C44CdDdB6a900fa2b585dd299e03d12FA4293BC"
];

function App() {
  const [account, setAccount] = useState("");
  const [contract, setContract] = useState(null);
  const [candidates, setCandidates] = useState([]);
  const [loading, setLoading] = useState(false);
  
  const [isAdmin, setIsAdmin] = useState(false);
  const [newCandidateName, setNewCandidateName] = useState("");
  const [ans1, setAns1] = useState(0);
  const [ans2, setAns2] = useState(0);
  const [ans3, setAns3] = useState(0);

  const [voterAns1, setVoterAns1] = useState(0);
  const [voterAns2, setVoterAns2] = useState(0);
  const [voterAns3, setVoterAns3] = useState(0);

  const [votingEnded, setVotingEnded] = useState(false);
  const [durationMinutes, setDurationMinutes] = useState(10);

  useEffect(() => {
    if (account && contract) {
      loadCandidates(contract);
      checkIfAdmin(contract, account);
      checkVotingStatus(contract);
    }
  }, [account, contract]);

  const initConnection = async () => {
    try {
      if (typeof window.ethereum !== "undefined") {
        const accounts = await window.ethereum.request({ method: "eth_requestAccounts" });
        const provider = new ethers.BrowserProvider(window.ethereum);
        const signer = await provider.getSigner();
        
        const electionContract = new ethers.Contract(contractAddress, electionAbi.abi, signer);

        setAccount(accounts[0]);
        setContract(electionContract);
      } else {
        alert("Please install MetaMask.");
      }
    } catch (error) {
      console.error("Connection error:", error);
    }
  };

  const checkIfAdmin = async (contractInstance, currentAccount) => {
    try {
      const adminAddress = await contractInstance.admin();
      setIsAdmin(adminAddress.toLowerCase() === currentAccount.toLowerCase());
    } catch (error) {
      console.error("Error checking admin status:", error);
    }
  };

  const checkVotingStatus = async (contractInstance) => {
    try {
      const endTime = await contractInstance.votingEnd();
      const currentTime = Math.floor(Date.now() / 1000);
      if (currentTime > Number(endTime)) {
        setVotingEnded(true);
      } else {
        setVotingEnded(false);
      }
    } catch (error) {
      console.error("Error checking time:", error);
    }
  };

  const loadCandidates = async (contractInstance) => {
    try {
      const allCandidates = await contractInstance.getAllCandidates();
      const items = allCandidates.map(candidate => ({
        id: candidate.id,
        name: candidate.name,
        voteCount: Number(candidate.voteCount),
        ans1: Number(candidate.answers[0]),
        ans2: Number(candidate.answers[1]),
        ans3: Number(candidate.answers[2])
      }));
      setCandidates(items);
      await checkVotingStatus(contractInstance);
    } catch (error) {
      console.error("Error loading candidates:", error);
    }
  };

  const getMerkleTree = () => {
    const values = votersWhitelist.map(addr => [addr]);
    return StandardMerkleTree.of(values, ["address"]);
  };

  const getMerkleProof = (voterAddress) => {
    const tree = getMerkleTree();
    for (const [i, v] of tree.entries()) {
      if (v[0].toLowerCase() === voterAddress.toLowerCase()) {
        return tree.getProof(i);
      }
    }
    return [];
  };

  const handleSetMerkleRoot = async () => {
    if (!contract) return;
    try {
      setLoading(true);
      const tree = getMerkleTree();
      const transaction = await contract.setMerkleRoot(tree.root);
      await transaction.wait();
      alert("Merkle Root (Voters Book) updated successfully!");
    } catch (error) {
      console.error("Merkle error:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleVote = async (candidateId) => {
    if (!contract) return;
    try {
      setLoading(true);
      const proof = getMerkleProof(account);
      const transaction = await contract.vote(candidateId, proof);
      await transaction.wait();
      alert("Vote submitted successfully! You received 1 token.");
      await loadCandidates(contract);
    } catch (error) {
      console.error("Voting error:", error);
      alert("Error: You may have already voted, or you are not in the voters list.");
    } finally {
      setLoading(false);
    }
  };

  const handleAlgoVote = async (e) => {
    e.preventDefault();
    if (!contract) return;
    try {
      setLoading(true);
      const proof = getMerkleProof(account);
      const transaction = await contract.voteByAlgorithm(voterAns1, voterAns2, voterAns3, proof);
      await transaction.wait();
      alert("Algorithmic vote submitted successfully! You received 1 token.");
      await loadCandidates(contract);
    } catch (error) {
      console.error("Algo voting error:", error);
      alert("Error submitting algorithmic vote.");
    } finally {
      setLoading(false);
    }
  };

  const handleAddCandidate = async (e) => {
    e.preventDefault(); 
    if (!contract || !newCandidateName) return;
    try {
      setLoading(true);
      const transaction = await contract.addCandidate(newCandidateName, ans1, ans2, ans3);
      await transaction.wait();
      alert("Candidate added!");
      setNewCandidateName(""); 
      await loadCandidates(contract); 
    } catch (error) {
      console.error("Error adding candidate:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleSetTimer = async (e) => {
    e.preventDefault();
    if (!contract) return;
    try {
      setLoading(true);
      const startTime = Math.floor(Date.now() / 1000);
      const endTime = startTime + (durationMinutes * 60);
      const transaction = await contract.setVotingPeriod(startTime, endTime);
      await transaction.wait();
      alert(`Voting period set for ${durationMinutes} minutes!`);
      setVotingEnded(false);
      await loadCandidates(contract);
    } catch (error) {
      console.error("Timer error:", error);
    } finally {
      setLoading(false);
    }
  };

  const displayCandidates = [...candidates];
  if (votingEnded) {
    displayCandidates.sort((a, b) => b.voteCount - a.voteCount);
  }

  return (
    <div className="App" style={{ padding: '40px', direction: 'rtl', fontFamily: 'Arial, sans-serif' }}>
      <header>
        <h1 style={{ color: '#2c3e50' }}>מערכת בחירות</h1>
        <hr />
      </header>

      <main>
        {!account ? (
          <div style={{ textAlign: 'center', marginTop: '50px' }}>
            <button onClick={initConnection} style={{ padding: '15px 30px', fontSize: '1.2em', cursor: 'pointer', backgroundColor: '#f39c12', border: 'none', borderRadius: '5px', color: 'white' }}>
              התחבר עם MetaMask
            </button>
          </div>
        ) : (
          <section>
            <div style={{ backgroundColor: '#ecf0f1', padding: '15px', borderRadius: '8px', marginBottom: '30px', borderRight: '5px solid #2980b9' }}>
              <strong>כתובת מחוברת:</strong> <span dir="ltr">{account}</span>
              {isAdmin && <span style={{ color: 'white', backgroundColor: '#e74c3c', padding: '3px 8px', borderRadius: '4px', marginRight: '10px', fontSize: '0.9em' }}>Admin</span>}
            </div>

            {isAdmin && (
              <div style={{ backgroundColor: '#fdf3e7', padding: '20px', borderRadius: '10px', marginBottom: '30px', border: '1px solid #e67e22' }}>
                <h3 style={{ margin: '0 0 15px 0', color: '#d35400' }}>פאנל ניהול</h3>
                
                <div style={{ marginBottom: '20px', paddingBottom: '15px', borderBottom: '1px solid #e67e22' }}>
                  <button onClick={handleSetMerkleRoot} disabled={loading} style={{ padding: '10px 15px', backgroundColor: '#e67e22', color: 'white', border: 'none', borderRadius: '5px', cursor: 'pointer' }}>
                    עדכן Merkle Root
                  </button>
                </div>

                <form onSubmit={handleAddCandidate} style={{ display: 'flex', gap: '15px', marginBottom: '15px', flexWrap: 'wrap', alignItems: 'flex-end' }}>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '5px' }}>
                    <label style={{ fontSize: '0.9em', fontWeight: 'bold', color: '#2c3e50' }}>שם מועמד</label>
                    <input type="text" value={newCandidateName} onChange={(e) => setNewCandidateName(e.target.value)} required style={{ padding: '8px', width: '130px', borderRadius: '4px', border: '1px solid #ccc' }} />
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '5px' }}>
                    <label style={{ fontSize: '0.9em', fontWeight: 'bold', color: '#2c3e50' }}>רגולציה</label>
                    <input type="number" min="1" max="10" value={ans1} onChange={(e) => setAns1(e.target.value)} required style={{ width: '60px', padding: '8px', borderRadius: '4px', border: '1px solid #ccc' }} />
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '5px' }}>
                    <label style={{ fontSize: '0.9em', fontWeight: 'bold', color: '#2c3e50' }}>פרטיות</label>
                    <input type="number" min="1" max="10" value={ans2} onChange={(e) => setAns2(e.target.value)} required style={{ width: '60px', padding: '8px', borderRadius: '4px', border: '1px solid #ccc' }} />
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '5px' }}>
                    <label style={{ fontSize: '0.9em', fontWeight: 'bold', color: '#2c3e50' }}>קהילה</label>
                    <input type="number" min="1" max="10" value={ans3} onChange={(e) => setAns3(e.target.value)} required style={{ width: '60px', padding: '8px', borderRadius: '4px', border: '1px solid #ccc' }} />
                  </div>
                  <button type="submit" disabled={loading} style={{ padding: '8px 15px', backgroundColor: '#27ae60', color: 'white', border: 'none', borderRadius: '4px', height: '35px', cursor: 'pointer' }}>
                    הוסף מועמד
                  </button>
                </form>

                <form onSubmit={handleSetTimer} style={{ display: 'flex', gap: '10px', alignItems: 'center', marginTop: '15px' }}>
                  <span style={{ fontWeight: 'bold', color: '#2c3e50' }}>זמן בחירות בדקות:</span>
                  <input type="number" value={durationMinutes} onChange={(e) => setDurationMinutes(e.target.value)} required style={{ width: '60px', padding: '8px', borderRadius: '4px', border: '1px solid #ccc' }} />
                  <button type="submit" disabled={loading} style={{ padding: '8px 15px', backgroundColor: '#8e44ad', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer' }}>הפעל טיימר חדש</button>
                </form>
              </div>
            )}

            {!votingEnded && (
              <div style={{ backgroundColor: '#e8f8f5', padding: '20px', borderRadius: '10px', marginBottom: '30px', border: '1px solid #1abc9c' }}>
                <h3 style={{ margin: '0 0 15px 0', color: '#16a085' }}>הצבעה אלגוריתמית</h3>
                <p>הזן את העדפותיך מ-1 עד 10 ב-3 נושאים, והמערכת תתאים עבורך את המועמד המושלם:</p>
                <form onSubmit={handleAlgoVote} style={{ display: 'flex', gap: '10px' }}>
                  <input type="number" min="1" max="10" placeholder="רגולציה" value={voterAns1} onChange={(e) => setVoterAns1(e.target.value)} required style={{ padding: '8px', width: '80px', borderRadius: '4px', border: '1px solid #ccc' }} />
                  <input type="number" min="1" max="10" placeholder="פרטיות" value={voterAns2} onChange={(e) => setVoterAns2(e.target.value)} required style={{ padding: '8px', width: '80px', borderRadius: '4px', border: '1px solid #ccc' }} />
                  <input type="number" min="1" max="10" placeholder="קהילה" value={voterAns3} onChange={(e) => setVoterAns3(e.target.value)} required style={{ padding: '8px', width: '80px', borderRadius: '4px', border: '1px solid #ccc' }} />
                  <button type="submit" disabled={loading} style={{ padding: '8px 15px', backgroundColor: '#1abc9c', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer' }}>בחר עבורי</button>
                </form>
              </div>
            )}

            {votingEnded ? (
              <h2 style={{ color: '#c0392b', textAlign: 'center' }}>הבחירות הסתיימו! להלן התוצאות:</h2>
            ) : (
              <h2>רשימת המועמדים</h2>
            )}

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '25px', marginTop: '20px' }}>
              {displayCandidates.map((candidate, index) => (
                <div key={candidate.id} style={{ border: votingEnded && index === 0 ? '3px solid #f1c40f' : '1px solid #ddd', padding: '25px', borderRadius: '15px', textAlign: 'center', backgroundColor: votingEnded && index === 0 ? '#fef9e7' : 'white', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                  
                  <div>
                    {votingEnded && index === 0 && <h3 style={{ color: '#f39c12', margin: '0 0 10px 0' }}>!!המנצח</h3>}
                    <h3 style={{ margin: '0 0 10px 0', color: '#2c3e50' }}>{candidate.name}</h3>
                    
                    <div style={{ backgroundColor: '#f9f9f9', padding: '10px', borderRadius: '8px', marginBottom: '15px', border: '1px solid #eee' }}>
                      <span style={{ fontSize: '0.9em', color: '#7f8c8d' }}>רגולציה: <strong>{candidate.ans1}</strong> | פרטיות: <strong>{candidate.ans2}</strong> | קהילה: <strong>{candidate.ans3}</strong></span>
                    </div>

                    <p style={{ fontSize: '1.3em', color: '#7f8c8d', margin: '0 0 15px 0' }}>
                      קולות: <strong style={{ color: '#27ae60' }}>{candidate.voteCount}</strong>
                    </p>
                  </div>
                  
                  <div>
                    {!votingEnded && (
                      <button 
                        disabled={loading}
                        onClick={() => handleVote(candidate.id)}
                        style={{ cursor: loading ? 'not-allowed' : 'pointer', backgroundColor: '#3498db', color: 'white', border: 'none', padding: '12px 25px', borderRadius: '5px', width: '100%' }}
                      >
                        הצבע ישירות
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}
      </main>
    </div>
  );
}

export default App;