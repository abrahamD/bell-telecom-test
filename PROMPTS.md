# Claude Code Prompts

## Initial Implementation Prompt
```
I need to implement a telecom cart Thin Experience API. I have two specification files that define the architecture and API contracts.

Please read these specifications and implement the solution:
@SPEC-A-architecture.md
@SPEC-B-api.md

Requirements:
- Use TypeScript and Node.js 20+
- Use Express.js as the HTTP framework
- Implement the SalesforceCartClient as a test double that simulates context expiry after 15 minutes
- Use in-memory storage (Map objects)
- Include unit tests for critical paths
- Follow hexagonal architecture as specified

Start with the domain layer, then infrastructure, then application, and finally the API layer.

Then add comprehensive unit tests for:
1. Cart domain model
2. CartService with mocked SalesforceCartClient
3. Context expiry scenarios

Use Jest as the testing framework.

Also create a README.md that includes:
- Setup instructions
- How to run the application
- How to run tests
- Brief explanation of architectural decisions
- Known limitations or gaps
```

### Notes

I accepted all of Claude Code's initial changes as the project was getting set up. Once all the code was generated, I inspected the project and read Claude's documentation. The project was satisfactory overall. Sophisticated in error handling and respect of immutability but simple in terms of application flow and abstractions.  

I noted the following which I didn't like:  

**Test helpers directly in the SalesforceCartClient**  
Some helper methods for the tests had been added directly in the `SalesforceCartClient` which goes against the Separation of Concerns principle. 

**Synchronous methods in the infrastructure layer**  
Methods in the `InMemoryCartStore` and `SalesforceCartClient` were synchronous which makes no sense for stand-in third-party adapters. Even if the `CartService` is async and the `SalesforceCartClient` is supposed to be a dummy class that simulates Salesforce integration, it would be expected that calls from this class be asynchronous.


I corrected the first error manually and asked Claude to fix the second one:

## Correction prompts

```
@src/infrastructure/InMemoryCartStore.ts and @src/infrastructure/SalesforceCartClient.ts have synchronous public methods. Since they are dummy storage adapters I need you to make all methods async and update the tests.
```

### Notes

I accepted all changes. I mainly asked Claude Code because of the repetitive nature of the task. The actual changes were pretty straightforward.

## Postman Collection for testing
I also got a Postman collection generated to manually test the project once completed.

```
Could you generate a Postman Collection in JSON format to test the project routes?
```
