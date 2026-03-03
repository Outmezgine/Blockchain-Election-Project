// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import "@openzeppelin/contracts/utils/cryptography/MerkleProof.sol";

contract Election is ERC20 {
    address public admin;
    uint256 public candidatesCount;
    
    uint256 public votingStart;
    uint256 public votingEnd;

    bytes32 public merkleRoot;
    mapping(address => bool) public hasVoted;

    struct Candidate {
        uint256 id;
        string name;
        uint256 voteCount;
        uint8[3] answers;
    }

    mapping(uint256 => Candidate) public candidates;

    event CandidateAdded(uint256 indexed candidateId, string name);
    event Voted(address indexed voter, uint256 indexed candidateId);

    constructor() ERC20("Election Token", "DOR") {
        admin = msg.sender;
        
        votingStart = block.timestamp;
        votingEnd = block.timestamp + 7 days;
        
        addCandidate("Candidate 1", 5, 5, 5);
        addCandidate("Candidate 2", 1, 9, 3);
        addCandidate("Candidate 3", 8, 2, 7);
    }

    modifier onlyAdmin() {
        require(msg.sender == admin, "Not admin");
        _;
    }

    modifier onlyDuringVoting() {
        require(block.timestamp >= votingStart && block.timestamp <= votingEnd, "Voting not active");
        _;
    }

    function addCandidate(string memory _name, uint8 _ans1, uint8 _ans2, uint8 _ans3) public onlyAdmin {
        require(_ans1 >= 1 && _ans1 <= 10, "Value must be 1-10");
        require(_ans2 >= 1 && _ans2 <= 10, "Value must be 1-10");
        require(_ans3 >= 1 && _ans3 <= 10, "Value must be 1-10");

        candidatesCount++;
        candidates[candidatesCount] = Candidate(candidatesCount, _name, 0, [_ans1, _ans2, _ans3]);
        emit CandidateAdded(candidatesCount, _name);
    }

    function setVotingPeriod(uint256 _votingStart, uint256 _votingEnd) public onlyAdmin {
        require(_votingEnd > _votingStart, "Invalid times");
        votingStart = _votingStart;
        votingEnd = _votingEnd;
    }

    function setMerkleRoot(bytes32 _merkleRoot) public onlyAdmin {
        merkleRoot = _merkleRoot;
    }

    function vote(uint256 _candidateId, bytes32[] calldata _merkleProof) public onlyDuringVoting {
        require(!hasVoted[msg.sender], "Already voted");
        require(_candidateId > 0 && _candidateId <= candidatesCount, "Invalid candidate");

        bytes32 leaf = keccak256(bytes.concat(keccak256(abi.encode(msg.sender))));
        require(MerkleProof.verify(_merkleProof, merkleRoot, leaf), "Not in voters list");

        hasVoted[msg.sender] = true;
        candidates[_candidateId].voteCount++;

        _mint(msg.sender, 1 * 10 ** decimals());
        emit Voted(msg.sender, _candidateId);
    } 

    function voteByAlgorithm(uint8 _ans1, uint8 _ans2, uint8 _ans3, bytes32[] calldata _merkleProof) public onlyDuringVoting {
        require(!hasVoted[msg.sender], "Already voted");
        require(_ans1 >= 1 && _ans1 <= 10, "Value must be 1-10");
        require(_ans2 >= 1 && _ans2 <= 10, "Value must be 1-10");
        require(_ans3 >= 1 && _ans3 <= 10, "Value must be 1-10");
        
        bytes32 leaf = keccak256(bytes.concat(keccak256(abi.encode(msg.sender))));
        require(MerkleProof.verify(_merkleProof, merkleRoot, leaf), "Not in voters list");

        uint256 bestCandidateId = 0;
        uint256 minDifference = 999; 

        for (uint256 i = 1; i <= candidatesCount; i++) {
            uint256 diff1;
            if (_ans1 > candidates[i].answers[0]) {
                diff1 = _ans1 - candidates[i].answers[0];
            } else {
                diff1 = candidates[i].answers[0] - _ans1;
            }

            uint256 diff2;
            if (_ans2 > candidates[i].answers[1]) {
                diff2 = _ans2 - candidates[i].answers[1];
            } else {
                diff2 = candidates[i].answers[1] - _ans2;
            }

            uint256 diff3;
            if (_ans3 > candidates[i].answers[2]) {
                diff3 = _ans3 - candidates[i].answers[2];
            } else {
                diff3 = candidates[i].answers[2] - _ans3;
            }
            
            uint256 totalDifference = diff1 + diff2 + diff3;

            if (totalDifference < minDifference) {
                minDifference = totalDifference;
                bestCandidateId = i;
            }
        }

        require(bestCandidateId > 0, "No candidate found");

        hasVoted[msg.sender] = true;
        candidates[bestCandidateId].voteCount++;
        
        _mint(msg.sender, 1 * 10 ** decimals());
        emit Voted(msg.sender, bestCandidateId);
    }

    function getAllCandidates() public view returns (Candidate[] memory) {
        Candidate[] memory allCandidates = new Candidate[](candidatesCount);
        for (uint256 i = 1; i <= candidatesCount; i++) {
            allCandidates[i - 1] = candidates[i];
        }
        return allCandidates;
    }
}