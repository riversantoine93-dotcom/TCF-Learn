// Additional model responses and decision-level choices for the three review lessons.
export const practiceSamples = {
 'turning-forward-2':{
  worked:'“Hi, I sent my job form last week. Is there a date when I can ask about the next step?”',
  changedCase:'The job post now gives a date for questions. Pick a day to send your note.',
 },
 'hvac-foundations-12':{
  worked:'“Gym unit. Model M24. Serial 4418. Read from the tag on the gym unit.”',
  changedCase:'A second label on the hall unit says M42. Which label belongs in the gym work order?',
  decision:['Use the model from the unit in the next room.', 'Use the brand name in place of the model.', 'Copy the old work order without reading the tag.'],
 },
 'it-support-2':{
  worked:'“Desk 14. At one, calls to the front desk failed. Other desks could still take calls. Please check desk 14.”',
  changedCase:'The call works at desk 14, but it now fails at desk 15. Write what changed in the ticket.',
  decision:['Write “all phones down” and send it to the crew.', 'Send just the time and leave out the desk and the task.', 'Ask for a new phone before you write down what failed.'],
 },
};
