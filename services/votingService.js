/**
 * Voting Service for Agent Consensus Building
 */
class VotingService {
  constructor() {
    this.votes = new Map(); // Map of voteId -> vote data
    this.voteResults = new Map(); // Map of topicId -> results
    this.consensusThreshold = 0.7; // 70% agreement needed
  }

  /**
   * Create a new vote for agents to participate in
   */
  createVote(topicId, question, options, antIds) {
    const voteId = `vote_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    
    const vote = {
      id: voteId,
      topicId,
      question,
      options: options.map(opt => ({
        id: opt.id || opt,
        text: typeof opt === 'string' ? opt : opt.text,
        votes: 0,
        voters: []
      })),
      antIds,
      status: 'active',
      createdAt: Date.now(),
      expiresAt: Date.now() + (5 * 60 * 1000) // 5 minutes
    };

    this.votes.set(voteId, vote);
    return vote;
  }

  /**
   * Submit a vote from an agent
   */
  submitVote(voteId, antId, optionId, confidence = 1.0) {
    const vote = this.votes.get(voteId);
    if (!vote) {
      throw new Error('Vote not found');
    }

    if (vote.status !== 'active') {
      throw new Error('Vote is no longer active');
    }

    if (!vote.antIds.includes(antId)) {
      throw new Error('Agent not authorized to vote in this poll');
    }

    // Remove previous vote from this agent
    vote.options.forEach(option => {
      const index = option.voters.findIndex(v => v.antId === antId);
      if (index !== -1) {
        option.voters.splice(index, 1);
        option.votes = Math.max(0, option.votes - 1);
      }
    });

    // Add new vote
    const option = vote.options.find(opt => opt.id === optionId);
    if (!option) {
      throw new Error('Invalid option');
    }

    option.votes += 1;
    option.voters.push({ antId, confidence, timestamp: Date.now() });

    // Check if all agents have voted
    const totalVoters = vote.antIds.length;
    const totalVotes = vote.options.reduce((sum, opt) => sum + opt.votes, 0);
    
    if (totalVotes >= totalVoters) {
      this.finalizeVote(voteId);
    }

    return vote;
  }

  /**
   * Finalize a vote and calculate results
   */
  finalizeVote(voteId) {
    const vote = this.votes.get(voteId);
    if (!vote) return null;

    vote.status = 'completed';
    vote.completedAt = Date.now();

    // Calculate results
    const totalVotes = vote.options.reduce((sum, opt) => sum + opt.votes, 0);
    const results = {
      voteId,
      topicId: vote.topicId,
      question: vote.question,
      totalVotes,
      options: vote.options.map(opt => ({
        ...opt,
        percentage: totalVotes > 0 ? (opt.votes / totalVotes) * 100 : 0
      })),
      winner: this.findWinner(vote.options),
      consensus: this.checkConsensus(vote.options, totalVotes),
      createdAt: vote.createdAt,
      completedAt: vote.completedAt
    };

    this.voteResults.set(vote.topicId, results);
    return results;
  }

  /**
   * Find the winning option
   */
  findWinner(options) {
    if (options.length === 0) return null;
    
    return options.reduce((winner, current) => {
      return current.votes > winner.votes ? current : winner;
    });
  }

  /**
   * Check if consensus has been reached
   */
  checkConsensus(options, totalVotes) {
    if (totalVotes === 0) return false;
    
    const winner = this.findWinner(options);
    const consensusPercentage = (winner.votes / totalVotes) * 100;
    
    return consensusPercentage >= (this.consensusThreshold * 100);
  }

  /**
   * Get vote results for a topic
   */
  getVoteResults(topicId) {
    return this.voteResults.get(topicId);
  }

  /**
   * Get all active votes
   */
  getActiveVotes() {
    return Array.from(this.votes.values()).filter(vote => vote.status === 'active');
  }

  /**
   * Get all completed votes
   */
  getCompletedVotes() {
    return Array.from(this.votes.values()).filter(vote => vote.status === 'completed');
  }

  /**
   * Create a vote for solution components
   */
  createSolutionVote(problemId, solutions, antIds) {
    const options = solutions.map((solution, index) => ({
      id: `solution_${index}`,
      text: solution.text || solution,
      solution: solution
    }));

    return this.createVote(
      `solution_${problemId}`,
      'Which solution component do you think is most valuable?',
      options,
      antIds
    );
  }

  /**
   * Create a vote for approach selection
   */
  createApproachVote(problemId, approaches, antIds) {
    const options = approaches.map((approach, index) => ({
      id: `approach_${index}`,
      text: approach.name || approach,
      description: approach.description || '',
      approach: approach
    }));

    return this.createVote(
      `approach_${problemId}`,
      'Which approach should we take to solve this problem?',
      options,
      antIds
    );
  }

  /**
   * Create a vote for consensus on final solution
   */
  createConsensusVote(problemId, finalSolution, antIds) {
    const options = [
      { id: 'approve', text: 'Approve this solution', solution: finalSolution },
      { id: 'reject', text: 'Reject this solution', solution: null },
      { id: 'modify', text: 'Modify this solution', solution: finalSolution }
    ];

    return this.createVote(
      `consensus_${problemId}`,
      'Do you approve of this final solution?',
      options,
      antIds
    );
  }

  /**
   * Get voting statistics
   */
  getVotingStats() {
    const allVotes = Array.from(this.votes.values());
    const activeVotes = allVotes.filter(v => v.status === 'active');
    const completedVotes = allVotes.filter(v => v.status === 'completed');
    
    const consensusVotes = completedVotes.filter(vote => {
      const results = this.voteResults.get(vote.topicId);
      return results && results.consensus;
    });

    return {
      totalVotes: allVotes.length,
      activeVotes: activeVotes.length,
      completedVotes: completedVotes.length,
      consensusReached: consensusVotes.length,
      consensusRate: completedVotes.length > 0 ? 
        (consensusVotes.length / completedVotes.length) * 100 : 0
    };
  }
}

export default new VotingService();
