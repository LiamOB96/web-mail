console.log("inbox.js loaded");
document.addEventListener('DOMContentLoaded', function() {

  // Use buttons to toggle between views
  document.querySelector('#inbox').addEventListener('click', () => load_mailbox('inbox'));
  document.querySelector('#sent').addEventListener('click', () => load_mailbox('sent'));
  document.querySelector('#archived').addEventListener('click', () => load_mailbox('archive'));
  document.querySelector('#compose').addEventListener('click', compose_email);

  // Listen form compose form being submitted
  document.querySelector('#compose-form').addEventListener('submit', send_email);

  // By default, load the inbox
  load_mailbox('inbox');
});

function compose_email() {

  // Show compose view and hide other views
  document.querySelector('#emails-view').style.display = 'none';
  document.querySelector('#compose-view').style.display = 'block';

  // Clear out composition fields
  document.querySelector('#compose-recipients').value = '';
  document.querySelector('#compose-subject').value = '';
  document.querySelector('#compose-body').value = '';
}

function load_mailbox(mailbox) {
  
  // Show the mailbox and hide other views
  document.querySelector('#emails-view').style.display = 'block';
  document.querySelector('#compose-view').style.display = 'none';

  // Show the mailbox name
  document.querySelector('#emails-view').innerHTML = `<h3>${mailbox.charAt(0).toUpperCase() + mailbox.slice(1)}</h3>`;

  // Get the emails
  fetch(`/emails/${mailbox}`)
  .then(response => response.json())
  .then(emails => {
    console.log(emails);
    if (emails.length === 0) {
      document.querySelector('#emails-view').innerHTML += '<p>No emails</p>';
      return;
    }
    
    emails.forEach(email => {
      const email_div = document.createElement('div');
      if (email.read) {
        email_div.style.backgroundColor = 'gray';
      } else {
        email_div.style.backgroundColor = 'white'
      }
      email_div.innerHTML = `${email.sender} - ${email.subject} - ${email.timestamp}`;
      document.querySelector('#emails-view').append(email_div);
      email_div.addEventListener('click', () => view_email(email.id))
    });
  })

}

function send_email(event) {
  event.preventDefault();
  // Get the form inputs
  const recipients = document.querySelector('#compose-recipients').value;
  const subject = document.querySelector('#compose-subject').value;
  const body = document.querySelector('#compose-body').value;

  // Send email
  fetch('/emails', {
    method: 'POST',
    body: JSON.stringify({
      recipients: recipients,
      subject: subject,
      body: body
    })
  })
  .then(response => response.json())
  .then(result => {
    console.log(result);
    // load sent mailbox
    load_mailbox('sent')
  });

}

function view_email(email_id) {
  // Show email view and hide other views
  document.querySelector('#emails-view').style.display = 'block';
  document.querySelector('#compose-view').style.display = 'none';

  // Clear the emails-view
  document.querySelector('#emails-view').innerHTML = '';

  // Get the email
  fetch(`/emails/${email_id}`)
  .then(response => response.json())
  .then(email => {
    console.log(email);
    const email_info = document.createElement('div');
    email_info.innerHTML = `
    <p><strong>${email.subject}</strong></p>
    <p>From: ${email.sender}</p>
    <p>To: ${email.recipients.join(', ')}</p>
    <p>Timestamp: ${email.timestamp}</p>
    <hr>
    <p>${email.body}</p>`;
    document.querySelector('#emails-view').append(email_info);

    fetch(`/emails/${email_id}`, {
      method: 'PUT',
      body: JSON.stringify({read:true})
    })

    if (email.sender != document.querySelector('h2').innerHTML){
      const button = document.createElement('button');
      if (email.archived) {
        button.innerHTML = 'Unarchive';
      } else {
        button.innerHTML = 'Archive';
      }
      button.addEventListener('click', () => {
        fetch(`/emails/${email.id}`, {
          method: 'PUT',
          body: JSON.stringify({
            archived: !email.archived
          })
        })
        .then(() => load_mailbox('inbox'));
      });
      document.querySelector('#emails-view').append(button);
  }

  const reply_button = document.createElement('button');
  reply_button.innerHTML = 'Reply';
  reply_button.addEventListener('click', () => reply_email(email));
  document.querySelector('#emails-view').append(reply_button);
  })
} 

function reply_email(email) {
  // Show the compose view
  document.querySelector('#emails-view').style.display = 'none';
  document.querySelector('#compose-view').style.display = 'block';

  // Pre fill the recipient as who we are replying to
  document.querySelector('#compose-recipients').value = email.sender;

  // Pre fill subject
  let subject = email.subject;
  if (!subject.startsWith('Re')) {
    subject = 'Re: ' + subject;
  }
  document.querySelector('#compose-subject').value = subject;

  // Pre fill body
  const body = `On ${email.timestamp} ${email.sender} wrote: \n${email.body}\n`;
  document.querySelector('#compose-body').value = body; 
}