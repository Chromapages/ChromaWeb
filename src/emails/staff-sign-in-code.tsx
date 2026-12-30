import {Body, Container, Head, Heading, Hr, Html, Preview, Section, Text, render} from "react-email";

// Adapts the code-first layout of React Email's Linear / Login Code template.
export function StaffSignInCodeEmail({code}: {code: string}) {
  return (
    <Html lang="en">
      <Head>
        <meta name="x-apple-disable-message-reformatting" />
      </Head>
      <Preview>Use this code to finish signing in to the ChromaPages staff inbox.</Preview>
      <Body style={{
        margin: 0,
        backgroundColor: "#efefed",
        color: "#0f1115",
        fontFamily: "Arial, Helvetica, sans-serif",
      }}>
        <Section style={{padding: "24px 12px"}}>
          <Container style={{
            width: "100%",
            maxWidth: "520px",
            backgroundColor: "#ffffff",
            border: "1px solid #dddfe8",
            borderTop: "5px solid #2c3892",
            borderRadius: "12px",
          }}>
            <Section style={{padding: "28px 24px 24px"}}>
              <Text style={{
                margin: "0 0 22px",
                color: "#2c3892",
                fontSize: "19px",
                lineHeight: "26px",
                fontWeight: 700,
              }}>ChromaPages</Text>
              <Heading as="h1" style={{
                margin: "0 0 10px",
                fontSize: "28px",
                lineHeight: "34px",
                letterSpacing: "-0.6px",
              }}>Your staff sign-in code</Heading>
              <Text style={{margin: "0 0 22px", fontSize: "16px", lineHeight: "24px", color: "#465268"}}>
                Enter this code in the tab where you started signing in to the staff inbox.
              </Text>
              <Section style={{
                backgroundColor: "#eef0fd",
                border: "1px solid #d7dcf7",
                borderRadius: "8px",
                textAlign: "center",
              }}>
                <Text style={{margin: "14px 0", lineHeight: "40px"}}>
                  <code style={{
                    color: "#202b75",
                    fontFamily: "Consolas, 'Courier New', monospace",
                    fontSize: "34px",
                    fontWeight: 700,
                    letterSpacing: "4px",
                    whiteSpace: "nowrap",
                  }}>{code}</code>
                </Text>
              </Section>
              <Text style={{margin: "12px 0 0", fontSize: "14px", lineHeight: "22px", color: "#465268"}}>
                This code expires 10 minutes after you requested it.
              </Text>
              <Hr style={{borderColor: "#dddfe8", margin: "22px 0 16px"}} />
              <Text style={{margin: 0, fontSize: "14px", lineHeight: "22px", color: "#465268"}}>
                If you didn’t try to sign in, ignore this email. Keep your code private.
              </Text>
            </Section>
          </Container>
        </Section>
      </Body>
    </Html>
  );
}

export function renderStaffSignInCodeEmail(code: string) {
  return render(<StaffSignInCodeEmail code={code} />);
}
